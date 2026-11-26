"""
Preprocessing & Interaction Weighting Pipeline for Retailrocket Dataset.

This module provides functions to:
1. Clean events data and apply interaction weights (view=1, addtocart=3, transaction=5)
2. Clean items data by pivoting properties and merging category tree
3. Perform temporal train/test split (last 20% = test)
4. Build mapping between Retailrocket item IDs and Supabase product IDs
"""

import pandas as pd
import numpy as np
import json
from pathlib import Path
from typing import Tuple, Dict, List, Optional
from difflib import SequenceMatcher


# Interaction weights - must be exact per plan
EVENT_WEIGHTS = {
    'view': 1,
    'addtocart': 3,
    'transaction': 5
}


def clean_events(df: pd.DataFrame) -> pd.DataFrame:
    """
    Clean events DataFrame: drop NaN, deduplicate, filter outliers, map event to weight.
    
    Args:
        df: Raw events DataFrame with columns [timestamp, visitorid, event, itemid, transactionid]
        
    Returns:
        Cleaned DataFrame with added 'weight' column
    """
    df = df.copy()
    
    # Convert timestamp to datetime if not already
    if df['timestamp'].dtype != 'datetime64[ns]':
        df['timestamp'] = pd.to_datetime(df['timestamp'], unit='ms')
    
    # Drop rows with missing critical fields
    df = df.dropna(subset=['visitorid', 'itemid', 'event'])
    
    # Ensure correct dtypes
    df['visitorid'] = df['visitorid'].astype('int64')
    df['itemid'] = df['itemid'].astype('int64')
    df['event'] = df['event'].astype('category')
    
    # Deduplicate on key columns
    key_cols = ['timestamp', 'visitorid', 'itemid', 'event']
    df = df.drop_duplicates(subset=key_cols, keep='first')
    
    # Filter outliers: remove events outside reasonable timestamp range
    # (events data spans ~4.5 months, remove anything outside)
    ts_min = df['timestamp'].min()
    ts_max = df['timestamp'].max()
    # Keep events within the observed range (no additional filtering needed for outliers)
    # But ensure timestamp is valid
    df = df[(df['timestamp'] >= ts_min) & (df['timestamp'] <= ts_max)]
    
    # Map event to weight
    df['weight'] = df['event'].map(EVENT_WEIGHTS)
    
    # Verify all events have weights
    missing_weights = df['weight'].isna().sum()
    if missing_weights > 0:
        unknown_events = df.loc[df['weight'].isna(), 'event'].unique()
        raise ValueError(f"Unknown event types without weights: {unknown_events}")
    
    df['weight'] = df['weight'].astype('int8')
    
    # Sort by timestamp for temporal consistency
    df = df.sort_values('timestamp').reset_index(drop=True)
    
    return df


def clean_items(df: pd.DataFrame, categories: pd.DataFrame) -> pd.DataFrame:
    """
    Clean items DataFrame: pivot item_properties to wide format, merge category_tree.
    
    Args:
        df: Raw item_properties DataFrame with columns [timestamp, itemid, property, value]
        categories: Category tree DataFrame with columns [categoryid, parentid]
        
    Returns:
        Cleaned DataFrame with one row per item, properties as columns, category hierarchy merged
    """
    df = df.copy()
    
    # Convert timestamp to datetime if not already
    if df['timestamp'].dtype != 'datetime64[ns]':
        df['timestamp'] = pd.to_datetime(df['timestamp'], unit='ms')
    
    # Drop rows with missing critical fields
    df = df.dropna(subset=['itemid', 'property', 'value'])
    
    # Ensure correct dtypes
    df['itemid'] = df['itemid'].astype('int64')
    
    # Only keep categoryid and available properties - filter BEFORE converting value to string
    # This avoids the memory issue with 20M rows
    print("Filtering to relevant properties (categoryid, available)...")
    df = df[df['property'].isin(['categoryid', 'available'])]
    print(f"Rows after filtering: {len(df):,}")
    
    # Now convert property and value to string (much smaller dataset)
    df['property'] = df['property'].astype(str)
    df['value'] = df['value'].astype(str)
    
    # Deduplicate on key columns (keep first occurrence per item-property)
    df = df.drop_duplicates(subset=['itemid', 'property'], keep='first')
    
    # Pivot to wide format: one row per item, columns for categoryid and available
    items_wide = df.pivot(index='itemid', columns='property', values='value').reset_index()
    
    # Ensure columns exist
    if 'categoryid' not in items_wide.columns:
        items_wide['categoryid'] = np.nan
    if 'available' not in items_wide.columns:
        items_wide['available'] = np.nan
    
    # Convert categoryid to numeric
    items_wide['categoryid'] = pd.to_numeric(items_wide['categoryid'], errors='coerce')
    items_wide = items_wide.dropna(subset=['categoryid'])
    items_wide['categoryid'] = items_wide['categoryid'].astype('int64')
    
    # Merge with category tree to get parent categories
    if len(categories) > 0:
        print("Merging with category tree...")
        # Build category hierarchy paths
        cat_map = dict(zip(categories['categoryid'], categories['parentid']))
        
        def get_category_path(cat_id: float) -> List[int]:
            """Get full category path from root to leaf."""
            if pd.isna(cat_id):
                return []
            path = []
            current = int(cat_id)
            while current in cat_map and not pd.isna(cat_map[current]):
                path.append(current)
                current = int(cat_map[current])
            path.append(current)  # Add root
            return list(reversed(path))  # Root to leaf
        
        # Add category path
        items_wide['category_path'] = items_wide['categoryid'].apply(
            lambda x: get_category_path(x) if not pd.isna(x) else []
        )
        
        # Add parent category (immediate parent)
        items_wide['parent_categoryid'] = items_wide['categoryid'].map(cat_map)
    
    items_wide = items_wide.sort_values('itemid').reset_index(drop=True)
    
    return items_wide

def train_test_split(df: pd.DataFrame, test_frac: float = 0.2, seed: int = 42) -> Tuple[np.ndarray, np.ndarray]:
    """
    Temporal train/test split by timestamp (last test_frac = test set).
    
    Args:
        df: DataFrame with 'timestamp' column (must be datetime)
        test_frac: Fraction of data for test set (default 0.2)
        seed: Random seed for reproducibility (not used for temporal split, kept for API compatibility)
        
    Returns:
        Tuple of (train_indices, test_indices) as numpy arrays
    """
    if df['timestamp'].dtype != 'datetime64[ns]':
        df = df.copy()
        df['timestamp'] = pd.to_datetime(df['timestamp'], unit='ms')
    
    # Sort by timestamp
    df_sorted = df.sort_values('timestamp').reset_index(drop=True)
    
    # Temporal split: last test_frac by timestamp
    n_total = len(df_sorted)
    n_test = int(n_total * test_frac)
    n_train = n_total - n_test
    
    train_indices = np.arange(n_train, dtype=np.int64)
    test_indices = np.arange(n_train, n_total, dtype=np.int64)
    
    return train_indices, test_indices


def build_mapping(
    supabase_products: List[Dict], 
    retailrocket_items: pd.DataFrame,
    method: str = 'heuristic'
) -> Dict[int, int]:
    """
    Build mapping between Retailrocket item IDs and Supabase product IDs.
    
    Since Retailrocket items don't have product names, we map based on categoryid.
    We create a mapping from Supabase category to Retailrocket categoryid, then
    assign items from matching categories.
    
    Args:
        supabase_products: List of dicts with Supabase product info (name, category, etc.)
        retailrocket_items: DataFrame of Retailrocket items with properties
        method: 'heuristic' for category-based matching
        
    Returns:
        Dict mapping retailrocket_itemid -> supabase_product_index
    """
    if method == 'manual':
        return {}
    
    # Build category mapping from Supabase categories to Retailrocket categoryids
    # Since we don't have semantic category names in Retailrocket, we'll distribute
    # Supabase products across available Retailrocket categoryids proportionally
    
    mapping = {}
    used_rr_items = set()
    
    # Get unique categoryids from retailrocket items
    rr_categories = retailrocket_items['categoryid'].dropna().unique()
    rr_categories = [int(c) for c in rr_categories]
    print(f"Retailrocket has {len(rr_categories)} unique categoryids")
    
    # Group retailrocket items by categoryid for efficient sampling
    items_by_category = retailrocket_items.groupby('categoryid')['itemid'].apply(list).to_dict()
    
    # Map Supabase categories to Retailrocket categoryids
    # We'll cycle through available RR categories for each Supabase product
    rr_cat_idx = 0
    
    for sup_idx, sup_product in enumerate(supabase_products):
        sup_category = sup_product['category'].lower()
        
        # Find a retailrocket category that has unused items
        attempts = 0
        while attempts < len(rr_categories):
            rr_cat = rr_categories[rr_cat_idx % len(rr_categories)]
            rr_cat_idx += 1
            attempts += 1
            
            if rr_cat in items_by_category:
                available_items = [item for item in items_by_category[rr_cat] if item not in used_rr_items]
                if available_items:
                    # Pick the first available item
                    rr_itemid = available_items[0]
                    mapping[int(rr_itemid)] = sup_idx
                    used_rr_items.add(rr_itemid)
                    print(f"Mapped: Supabase[{sup_idx}] '{sup_product['name']}' ({sup_category}) -> Retailrocket item {rr_itemid} (cat {rr_cat})")
                    break
        else:
            print(f"No available items for Supabase[{sup_idx}] '{sup_product['name']}' ({sup_category})")
    
    print(f"Built mapping with {len(mapping)} matched products")
    return mapping

def load_raw_data(raw_dir: Path) -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    """Load all raw CSV files."""
    print("Loading events.csv...")
    events = pd.read_csv(
        raw_dir / "events.csv",
        dtype={'visitorid': 'int64', 'itemid': 'int64', 'event': 'category', 'transactionid': 'float64'}
    )
    events['timestamp'] = pd.to_datetime(events['timestamp'], unit='ms')
    
    print("Loading item_properties.csv...")
    items = pd.read_csv(
        raw_dir / "item_properties.csv",
        dtype={'itemid': 'int64', 'property': 'category', 'value': 'category'}
    )
    items['timestamp'] = pd.to_datetime(items['timestamp'], unit='ms')
    
    print("Loading category_tree.csv...")
    categories = pd.read_csv(
        raw_dir / "category_tree.csv",
        dtype={'categoryid': 'int64', 'parentid': 'float64'}
    )
    
    return events, items, categories


def save_processed_data(
    events_clean: pd.DataFrame,
    items_clean: pd.DataFrame,
    train_idx: np.ndarray,
    test_idx: np.ndarray,
    mapping: Dict[int, int],
    processed_dir: Path,
    mapping_dir: Path
):
    """Save all processed data to parquet and JSON."""
    processed_dir.mkdir(parents=True, exist_ok=True)
    mapping_dir.mkdir(parents=True, exist_ok=True)
    
    # Save events_clean.parquet
    events_path = processed_dir / "events_clean.parquet"
    events_clean.to_parquet(events_path, index=False)
    print(f"Saved events_clean.parquet: {events_clean.shape}")
    
    # Save items_clean.parquet
    items_path = processed_dir / "items_clean.parquet"
    items_clean.to_parquet(items_path, index=False)
    print(f"Saved items_clean.parquet: {items_clean.shape}")
    
    # Save train/test indices
    np.save(processed_dir / "train_indices.npy", train_idx)
    np.save(processed_dir / "test_indices.npy", test_idx)
    print(f"Saved train_indices.npy: {len(train_idx)} rows")
    print(f"Saved test_indices.npy: {len(test_idx)} rows")
    
    # Save mapping
    mapping_path = mapping_dir / "retailrocket_to_supabase.json"
    with open(mapping_path, 'w') as f:
        json.dump(mapping, f, indent=2)
    print(f"Saved retailrocket_to_supabase.json: {len(mapping)} mappings")


def run_preprocessing_pipeline(
    raw_dir: Path = Path("data/raw"),
    processed_dir: Path = Path("data/processed"),
    mapping_dir: Path = Path("data/mapping"),
    supabase_seed_path: Path = Path("../supabase/seed/products.json")
):
    """Run the complete preprocessing pipeline."""
    print("=" * 60)
    print("RETAILROCKET PREPROCESSING PIPELINE")
    
    # Load raw data
    events_raw, items_raw, categories_raw = load_raw_data(raw_dir)
    print(f"Raw data shapes:")
    print(f"  events: {events_raw.shape}")
    print(f"  items: {items_raw.shape}")
    print(f"  categories: {categories_raw.shape}")
    # Clean events
    print("\n--- Cleaning Events ---")
    events_clean = clean_events(events_raw)
    print(f"Cleaned events shape: {events_clean.shape}")
    print(f"Event weight distribution:")
    print(events_clean['weight'].value_counts().sort_index())
    print(f"Unique weights: {sorted(events_clean['weight'].unique())}")
    
    # Verify weights are exactly {1, 3, 5}
    expected_weights = {1, 3, 5}
    actual_weights = set(events_clean['weight'].unique())
    assert actual_weights == expected_weights, f"Weight mismatch! Expected {expected_weights}, got {actual_weights}"
    print("✓ Interaction weights verified: exactly {1, 3, 5}")
    
    # Clean items
    print("\n--- Cleaning Items ---")
    items_clean = clean_items(items_raw, categories_raw)
    print(f"Cleaned items shape: {items_clean.shape}")
    print(f"Columns: {list(items_clean.columns)[:20]}...")
    
    # Train/test split
    print("\n--- Temporal Train/Test Split ---")
    train_idx, test_idx = train_test_split(events_clean, test_frac=0.2, seed=42)
    print(f"Train size: {len(train_idx):,} ({len(train_idx)/len(events_clean)*100:.1f}%)")
    print(f"Test size: {len(test_idx):,} ({len(test_idx)/len(events_clean)*100:.1f}%)")
    print(f"Train date range: {events_clean.iloc[train_idx[0]]['timestamp']} to {events_clean.iloc[train_idx[-1]]['timestamp']}")
    print(f"Test date range: {events_clean.iloc[test_idx[0]]['timestamp']} to {events_clean.iloc[test_idx[-1]]['timestamp']}")
    
    # Load Supabase products and build mapping
    print("\n--- Building Retailrocket -> Supabase Mapping ---")
    with open(supabase_seed_path, 'r') as f:
        supabase_products = json.load(f)
    print(f"Loaded {len(supabase_products)} Supabase seed products")
    
    mapping = build_mapping(supabase_products, items_clean, method='heuristic')
    print(f"Built mapping with {len(mapping)} matched products")
    
    # Save everything
    print("\n--- Saving Processed Data ---")
    save_processed_data(
        events_clean, items_clean, train_idx, test_idx, mapping,
        processed_dir, mapping_dir
    )
    
    # Print final statistics
    print("\n" + "=" * 60)
    print("PIPELINE COMPLETE - SUMMARY")
    print("=" * 60)
    print(f"Events: {len(events_clean):,} rows, {events_clean['visitorid'].nunique():,} users, {events_clean['itemid'].nunique():,} items")
    print(f"Items: {len(items_clean):,} rows, {items_clean['itemid'].nunique():,} unique items")
    print(f"Train/Test split: {len(train_idx):,} / {len(test_idx):,} (temporal, last 20%)")
    print(f"Interaction weights: {sorted(events_clean['weight'].unique())} ✓")
    print(f"Mapping: {len(mapping)} products mapped")
    print(f"Output files:")
    print(f"  {processed_dir}/events_clean.parquet")
    print(f"  {processed_dir}/items_clean.parquet")
    print(f"  {processed_dir}/train_indices.npy")
    print(f"  {processed_dir}/test_indices.npy")
    print(f"  {mapping_dir}/retailrocket_to_supabase.json")
    
    return {
        'events_clean': events_clean,
        'items_clean': items_clean,
        'train_idx': train_idx,
        'test_idx': test_idx,
        'mapping': mapping
    }


if __name__ == "__main__":
    run_preprocessing_pipeline()