"""
Content-Based Filtering Model (TF-IDF + Cosine Similarity)

This module trains a content-based recommendation model using TF-IDF vectorization
and cosine similarity. It uses item properties (category hierarchy, availability)
to build item profiles and compute similarity matrix.

Artifacts saved:
- tfidf_vectorizer.pkl: Fitted TF-IDF vectorizer
- item_similarity.npz: Sparse CSR similarity matrix (top-100 per item)
- item_id_to_idx.json: Mapping from itemid to matrix row index
"""

import pandas as pd
import numpy as np
import json
import pickle
from pathlib import Path
from typing import Tuple, List, Dict
from scipy.sparse import csr_matrix, save_npz, load_npz
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import warnings
warnings.filterwarnings('ignore')


# Default paths
DEFAULT_ITEMS_PATH = Path("data/processed/items_clean.parquet")
DEFAULT_EVENTS_PATH = Path("data/processed/events_clean.parquet")
DEFAULT_OUTPUT_DIR = Path("models/content_based")
DEFAULT_MAX_FEATURES = 10000
DEFAULT_NGRAM_RANGE = (1, 2)
DEFAULT_TOP_K = 100


def build_corpus(items_df: pd.DataFrame) -> List[str]:
    """
    Build text corpus from item properties for TF-IDF vectorization.
    
    Concatenates: category_path + parent_categoryid + categoryid + available
    Each item gets a text representation of its category hierarchy and properties.
    
    Args:
        items_df: DataFrame with columns [itemid, available, categoryid, category_path, parent_categoryid]
        
    Returns:
        List of text strings, one per item (ordered by itemid)
    """
    items_df = items_df.sort_values('itemid').reset_index(drop=True)
    corpus = []
    
    for _, row in items_df.iterrows():
        parts = []
        
        # Category path (hierarchical categories from root to leaf)
        if isinstance(row['category_path'], (list, np.ndarray)) and len(row['category_path']) > 0:
            path_str = ' '.join([f"cat_{c}" for c in row['category_path']])
            parts.append(path_str)
        
        # Parent category
        if pd.notna(row['parent_categoryid']):
            parts.append(f"parent_cat_{int(row['parent_categoryid'])}")
        
        # Current category
        if pd.notna(row['categoryid']):
            parts.append(f"cat_{int(row['categoryid'])}")
        
        # Availability
        if pd.notna(row['available']):
            parts.append(f"available_{row['available']}")
        
        # Join all parts
        text = ' '.join(parts) if parts else "empty"
        corpus.append(text)
    
    return corpus


def fit_tfidf(
    corpus: List[str],
    max_features: int = DEFAULT_MAX_FEATURES,
    ngram_range: Tuple[int, int] = DEFAULT_NGRAM_RANGE
) -> Tuple[TfidfVectorizer, csr_matrix]:
    """
    Fit TF-IDF vectorizer on corpus and transform to TF-IDF matrix.
    
    Args:
        corpus: List of text strings
        max_features: Maximum number of TF-IDF features
        ngram_range: N-gram range for TF-IDF
        
    Returns:
        Tuple of (fitted_vectorizer, tfidf_matrix_csr)
    """
    print(f"Fitting TF-IDF vectorizer (max_features={max_features}, ngram_range={ngram_range})...")
    
    vectorizer = TfidfVectorizer(
        max_features=max_features,
        ngram_range=ngram_range,
        stop_words=None,  # Our tokens are category IDs, not natural language
        lowercase=False,  # Preserve case for cat_XXX tokens
        token_pattern=r'(?u)\b\w+\b',  # Match word boundaries
        min_df=1,
        max_df=0.95,
        sublinear_tf=True,
        norm='l2'
    )
    
    tfidf_matrix = vectorizer.fit_transform(corpus)
    print(f"TF-IDF matrix shape: {tfidf_matrix.shape}")
    print(f"Vocabulary size: {len(vectorizer.vocabulary_)}")
    print(f"Matrix density: {tfidf_matrix.nnz / (tfidf_matrix.shape[0] * tfidf_matrix.shape[1]) * 100:.4f}%")
    
    return vectorizer, tfidf_matrix


def compute_similarity(
    tfidf_matrix: csr_matrix,
    top_k: int = DEFAULT_TOP_K
) -> csr_matrix:
    """
    Compute cosine similarity matrix and keep only top-k per item for sparsity.
    Uses efficient chunked computation with argpartition for top-k selection.
    
    Args:
        tfidf_matrix: TF-IDF matrix (n_items, n_features)
        top_k: Number of top similar items to keep per row
        
    Returns:
        Sparse CSR similarity matrix with top-k per row
    """
    n_items = tfidf_matrix.shape[0]
    print(f"Computing cosine similarity for {n_items} items...")
    print(f"Keeping top-{top_k} similar items per item...")
    
    # Pre-allocate arrays for COO format construction
    # We'll build row by row and collect data
    all_data = []
    all_row_indices = []
    all_col_indices = []
    
    # Process in chunks for memory efficiency
    chunk_size = min(2000, n_items)
    
    for i in range(0, n_items, chunk_size):
        end = min(i + chunk_size, n_items)
        chunk = tfidf_matrix[i:end]
        
        # Compute similarity of chunk against all items
        # dense_output=False returns sparse matrix
        chunk_sim = cosine_similarity(chunk, tfidf_matrix, dense_output=False)
        
        # Process each row in chunk to keep top-k
        for row_idx in range(chunk_sim.shape[0]):
            row = chunk_sim.getrow(row_idx)
            
            if row.nnz > top_k:
                # Use argpartition for efficient top-k selection
                # We want the indices of the top-k values
                top_k_indices = np.argpartition(row.data, -top_k)[-top_k:]
                # Sort those top-k by value descending
                top_k_indices = top_k_indices[np.argsort(-row.data[top_k_indices])]
                
                # Extract top-k data
                row_data = row.data[top_k_indices]
                row_indices = row.indices[top_k_indices]
            else:
                row_data = row.data
                row_indices = row.indices
            
            # Add to collection (row index in full matrix is i + row_idx)
            global_row = i + row_idx
            all_data.extend(row_data)
            all_row_indices.extend([global_row] * len(row_data))
            all_col_indices.extend(row_indices)
        
        if (i // chunk_size + 1) % 10 == 0 or end == n_items:
            print(f"  Processed {end}/{n_items} items...")
    
    # Build final sparse matrix from COO
    sim_matrix = csr_matrix(
        (np.array(all_data, dtype=np.float32), 
         (np.array(all_row_indices), np.array(all_col_indices))),
        shape=(n_items, n_items)
    )
    
    print(f"Similarity matrix shape: {sim_matrix.shape}")
    print(f"Non-zero entries: {sim_matrix.nnz:,}")
    print(f"Avg non-zeros per row: {sim_matrix.nnz / n_items:.1f}")
    print(f"Matrix density: {sim_matrix.nnz / (n_items * n_items) * 100:.4f}%")
    
    return sim_matrix


def save_artifacts(
    vectorizer: TfidfVectorizer,
    sim_matrix: csr_matrix,
    item_ids: np.ndarray,
    out_dir: Path
) -> None:
    """
    Save all model artifacts to disk.
    
    Args:
        vectorizer: Fitted TF-IDF vectorizer
        sim_matrix: Sparse similarity matrix
        item_ids: Array of item IDs (ordered by matrix row)
        out_dir: Output directory
    """
    out_dir.mkdir(parents=True, exist_ok=True)
    
    # Save vectorizer
    vectorizer_path = out_dir / "tfidf_vectorizer.pkl"
    with open(vectorizer_path, 'wb') as f:
        pickle.dump(vectorizer, f)
    print(f"Saved vectorizer to {vectorizer_path}")
    
    # Save similarity matrix
    sim_path = out_dir / "item_similarity.npz"
    save_npz(sim_path, sim_matrix)
    print(f"Saved similarity matrix to {sim_path}")
    
    # Save item ID to index mapping
    mapping = {int(item_id): int(idx) for idx, item_id in enumerate(item_ids)}
    mapping_path = out_dir / "item_id_to_idx.json"
    with open(mapping_path, 'w') as f:
        json.dump(mapping, f)
    print(f"Saved item ID mapping to {mapping_path}")
    
    # Save metadata
    metadata = {
        "n_items": int(sim_matrix.shape[0]),
        "n_features": int(len(vectorizer.vocabulary_)),
        "nnz": int(sim_matrix.nnz),
        "avg_nnz_per_row": float(sim_matrix.nnz / sim_matrix.shape[0]),
        "top_k": int(DEFAULT_TOP_K),
        "max_features": int(DEFAULT_MAX_FEATURES),
        "ngram_range": list(DEFAULT_NGRAM_RANGE)
    }
    metadata_path = out_dir / "metadata.json"
    with open(metadata_path, 'w') as f:
        json.dump(metadata, f, indent=2)
    print(f"Saved metadata to {metadata_path}")


def load_artifacts(model_dir: Path) -> Tuple[TfidfVectorizer, csr_matrix, Dict[int, int]]:
    """
    Load model artifacts from disk.
    
    Args:
        model_dir: Directory containing artifacts
        
    Returns:
        Tuple of (vectorizer, similarity_matrix, item_id_to_idx_mapping)
    """
    vectorizer_path = model_dir / "tfidf_vectorizer.pkl"
    sim_path = model_dir / "item_similarity.npz"
    mapping_path = model_dir / "item_id_to_idx.json"
    
    with open(vectorizer_path, 'rb') as f:
        vectorizer = pickle.load(f)
    
    sim_matrix = load_npz(sim_path)
    
    with open(mapping_path, 'r') as f:
        item_id_to_idx = {int(k): int(v) for k, v in json.load(f).items()}
    
    return vectorizer, sim_matrix, item_id_to_idx


def get_similar_items(
    item_id: int,
    sim_matrix: csr_matrix,
    item_id_to_idx: Dict[int, int],
    idx_to_item_id: Dict[int, int],
    top_n: int = 5
) -> List[Tuple[int, float]]:
    """
    Get top-N similar items for a given item ID.
    
    Args:
        item_id: Query item ID
        sim_matrix: Similarity matrix
        item_id_to_idx: Mapping from item_id to matrix row index
        idx_to_item_id: Mapping from matrix row index to item_id
        top_n: Number of similar items to return
        
    Returns:
        List of (item_id, similarity_score) tuples
    """
    if item_id not in item_id_to_idx:
        return []
    
    row_idx = item_id_to_idx[item_id]
    row = sim_matrix.getrow(row_idx)
    
    if row.nnz == 0:
        return []
    
    # Get top-N (excluding self if present)
    similar_indices = row.indices
    similar_scores = row.data
    
    # Sort by score descending
    sort_idx = np.argsort(-similar_scores)
    similar_indices = similar_indices[sort_idx]
    similar_scores = similar_scores[sort_idx]
    
    # Build results (skip self if present)
    results = []
    for idx, score in zip(similar_indices, similar_scores):
        sim_item_id = idx_to_item_id.get(idx)
        if sim_item_id is not None and sim_item_id != item_id:
            results.append((sim_item_id, float(score)))
        if len(results) >= top_n:
            break
    
    return results


def run_training_pipeline(
    items_path: Path = DEFAULT_ITEMS_PATH,
    events_path: Path = DEFAULT_EVENTS_PATH,
    output_dir: Path = DEFAULT_OUTPUT_DIR,
    max_features: int = DEFAULT_MAX_FEATURES,
    ngram_range: Tuple[int, int] = DEFAULT_NGRAM_RANGE,
    top_k: int = DEFAULT_TOP_K
) -> Dict:
    """
    Run the complete content-based model training pipeline.
    
    Args:
        items_path: Path to items_clean.parquet
        events_path: Path to events_clean.parquet (to filter items with interactions)
        output_dir: Directory to save artifacts
        max_features: TF-IDF max features
        ngram_range: TF-IDF ngram range
        top_k: Top-k similar items to keep per row
        
    Returns:
        Dictionary with training results and metadata
    """
    print("=" * 60)
    print("CONTENT-BASED MODEL TRAINING PIPELINE")
    print("=" * 60)
    
    # Load items
    print(f"\nLoading items from {items_path}...")
    items_df = pd.read_parquet(items_path)
    print(f"Total items: {len(items_df):,}")
    
    # Load events to filter items that have interactions
    print(f"Loading events from {events_path}...")
    events_df = pd.read_parquet(events_path)
    items_with_events = events_df['itemid'].unique()
    print(f"Items with events: {len(items_with_events):,}")
    
    # Filter items to only those with events
    items_df = items_df[items_df['itemid'].isin(items_with_events)].copy()
    items_df = items_df.sort_values('itemid').reset_index(drop=True)
    print(f"Filtered items for training: {len(items_df):,}")
    
    # Build corpus
    print("\nBuilding corpus...")
    corpus = build_corpus(items_df)
    print(f"Corpus size: {len(corpus)}")
    print(f"Sample document: {corpus[0][:200]}...")
    
    # Fit TF-IDF
    print("\n--- Fitting TF-IDF ---")
    vectorizer, tfidf_matrix = fit_tfidf(corpus, max_features, ngram_range)
    
    # Compute similarity
    print("\n--- Computing Similarity ---")
    sim_matrix = compute_similarity(tfidf_matrix, top_k)
    
    # Save artifacts
    print("\n--- Saving Artifacts ---")
    item_ids = items_df['itemid'].values
    save_artifacts(vectorizer, sim_matrix, item_ids, output_dir)
    
    # Print summary
    print("\n" + "=" * 60)
    print("TRAINING COMPLETE - SUMMARY")
    print("=" * 60)
    print(f"Items (with events): {len(items_df):,}")
    print(f"TF-IDF features: {len(vectorizer.vocabulary_):,}")
    print(f"Similarity matrix: {sim_matrix.shape[0]:,} x {sim_matrix.shape[1]:,}")
    print(f"Non-zero entries: {sim_matrix.nnz:,}")
    print(f"Avg non-zeros per row: {sim_matrix.nnz / sim_matrix.shape[0]:.1f}")
    print(f"Artifacts saved to: {output_dir}")
    print("=" * 60)
    
    return {
        'n_items': len(items_df),
        'n_features': len(vectorizer.vocabulary_),
        'sim_shape': sim_matrix.shape,
        'nnz': sim_matrix.nnz,
        'output_dir': str(output_dir)
    }


if __name__ == "__main__":
    run_training_pipeline()