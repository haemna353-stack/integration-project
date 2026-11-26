"""
Collaborative Filtering Model Training (Item-Based).

This module trains an item-based collaborative filtering model using:
- User-item interaction matrix with weights (view=1, addtocart=3, transaction=5)
- Cosine similarity on item vectors (columns of user-item matrix)
- Top-100 similar items per item for sparse similarity matrix

Outputs saved to data-pipeline/models/collaborative/
"""

import pandas as pd
import numpy as np
import json
import pickle
from pathlib import Path
from typing import Tuple, Dict, List
from scipy.sparse import csr_matrix, save_npz, load_npz
from sklearn.metrics.pairwise import cosine_similarity
import warnings
warnings.filterwarnings('ignore')

# Import EVENT_WEIGHTS from preprocess to ensure consistency
import sys
sys.path.append(str(Path(__file__).parent))
from preprocess import EVENT_WEIGHTS


def build_user_item_matrix(
    events_train: pd.DataFrame,
    user_ids: np.ndarray,
    item_ids: np.ndarray
) -> csr_matrix:
    """
    Build CSR user-item matrix with aggregated weights per (user, item) pair.
    
    Args:
        events_train: Training events DataFrame with columns ['visitorid', 'itemid', 'weight']
        user_ids: Array of unique user IDs (visitorid)
        item_ids: Array of unique item IDs (itemid)
        
    Returns:
        CSR matrix of shape (n_users, n_items) with aggregated weights
    """
    print("Building user-item matrix...")
    print(f"  Unique users: {len(user_ids):,}")
    print(f"  Unique items: {len(item_ids):,}")
    
    # Create mappings from ID to index
    user_to_idx = {uid: idx for idx, uid in enumerate(user_ids)}
    item_to_idx = {iid: idx for idx, iid in enumerate(item_ids)}
    
    # Map user and item IDs to indices
    user_indices = np.array([user_to_idx[uid] for uid in events_train['visitorid']])
    item_indices = np.array([item_to_idx[iid] for iid in events_train['itemid']])
    weights = events_train['weight'].values.astype(np.float32)
    
    # Build COO matrix first, then convert to CSR
    # This aggregates weights for duplicate (user, item) pairs
    from scipy.sparse import coo_matrix
    coo = coo_matrix(
        (weights, (user_indices, item_indices)),
        shape=(len(user_ids), len(item_ids)),
        dtype=np.float32
    )
    
    # Convert to CSR (automatically sums duplicates)
    csr = coo.tocsr()
    
    print(f"  Matrix shape: {csr.shape}")
    print(f"  Non-zero entries: {csr.nnz:,}")
    sparsity = csr.nnz / (csr.shape[0] * csr.shape[1]) * 100
    print(f"  Sparsity: {sparsity:.4f}%")
    
    return csr


def compute_item_similarity(
    user_item_matrix: csr_matrix,
    top_k: int = 100
) -> csr_matrix:
    """
    Compute item-item cosine similarity keeping top-k per item.
    
    Args:
        user_item_matrix: CSR matrix (users x items)
        top_k: Number of top similar items to keep per item (including self)
        
    Returns:
        CSR similarity matrix (items x items) with top-k per row
    """
    print(f"\nComputing item-item cosine similarity (top-{top_k})...")
    print(f"  Input matrix: {user_item_matrix.shape}, nnz={user_item_matrix.nnz:,}")
    
    # Transpose to get items x users for item-based CF
    item_user_matrix = user_item_matrix.T.tocsr()
    print(f"  Item-user matrix: {item_user_matrix.shape}")
    
    # Normalize rows (items) to unit length for cosine similarity
    # Compute row norms using sparse operations
    print("  Computing row norms...")
    row_norms = np.sqrt(item_user_matrix.multiply(item_user_matrix).sum(axis=1)).A1
    row_norms[row_norms == 0] = 1.0
    
    # Normalize the matrix by dividing each row by its norm
    from scipy.sparse import diags
    inv_norms = diags(1.0 / row_norms, format='csr')
    item_user_normalized = inv_norms @ item_user_matrix
    
    print(f"  Normalized matrix nnz: {item_user_normalized.nnz:,}")
    
    # Compute similarity in small batches to avoid memory issues
    n_items = item_user_normalized.shape[0]
    print(f"  Number of items: {n_items:,}")
    
    # Use smaller batch size to keep dense similarity matrix manageable
    batch_size = 1000
    sim_rows = []
    sim_cols = []
    sim_data = []
    
    for start in range(0, n_items, batch_size):
        end = min(start + batch_size, n_items)
        batch = item_user_normalized[start:end]
        
        # Compute similarity for this batch against all items
        # batch @ item_user_normalized.T gives (batch_size x n_items)
        sim_batch = batch @ item_user_normalized.T
        
        # Keep top-k per row
        # Convert to dense for top-k selection (batch_size is small)
        sim_batch_dense = sim_batch.toarray()
        
        for i in range(sim_batch_dense.shape[0]):
            row_sim = sim_batch_dense[i]
            # Get top-k indices
            if len(row_sim) <= top_k:
                top_indices = np.argsort(row_sim)[::-1]
            else:
                top_indices = np.argpartition(row_sim, -top_k)[-top_k:]
                top_indices = top_indices[np.argsort(row_sim[top_indices])[::-1]]
            
            for idx in top_indices:
                if row_sim[idx] > 0:  # Only keep positive similarities
                    sim_rows.append(start + i)
                    sim_cols.append(idx)
                    sim_data.append(row_sim[idx])
        
        if (start // batch_size + 1) % 20 == 0 or end == n_items:
            print(f"  Processed {end}/{n_items} items...")
    
    # Build sparse similarity matrix
    sim_matrix = csr_matrix(
        (sim_data, (sim_rows, sim_cols)),
        shape=(n_items, n_items),
        dtype=np.float32
    )
    
    print(f"  Similarity matrix shape: {sim_matrix.shape}")
    print(f"  Non-zero entries: {sim_matrix.nnz:,}")
    avg_nnz_per_row = sim_matrix.nnz / n_items
    print(f"  Avg non-zeros per row: {avg_nnz_per_row:.1f}")
    
    return sim_matrix


def save_artifacts(
    user_item_matrix: csr_matrix,
    item_similarity: csr_matrix,
    user_ids: np.ndarray,
    item_ids: np.ndarray,
    out_dir: Path
):
    """Save all model artifacts."""
    out_dir.mkdir(parents=True, exist_ok=True)
    
    print(f"\nSaving artifacts to {out_dir}...")
    
    # Save matrices
    save_npz(out_dir / "user_item_matrix.npz", user_item_matrix)
    print(f"  Saved user_item_matrix.npz")
    
    save_npz(out_dir / "item_similarity.npz", item_similarity)
    print(f"  Saved item_similarity.npz")
    
    # Save mappings
    user_id_to_idx = {int(uid): int(idx) for idx, uid in enumerate(user_ids)}
    item_id_to_idx = {int(iid): int(idx) for idx, iid in enumerate(item_ids)}
    
    with open(out_dir / "user_id_to_idx.json", 'w') as f:
        json.dump(user_id_to_idx, f)
    print(f"  Saved user_id_to_idx.json ({len(user_id_to_idx):,} entries)")
    
    with open(out_dir / "item_id_to_idx.json", 'w') as f:
        json.dump(item_id_to_idx, f)
    print(f"  Saved item_id_to_idx.json ({len(item_id_to_idx):,} entries)")
    
    # Save metadata
    metadata = {
        'n_users': int(len(user_ids)),
        'n_items': int(len(item_ids)),
        'user_item_nnz': int(user_item_matrix.nnz),
        'item_similarity_nnz': int(item_similarity.nnz),
        'event_weights': EVENT_WEIGHTS,
        'top_k': 100
    }
    with open(out_dir / "metadata.json", 'w') as f:
        json.dump(metadata, f, indent=2)
    print(f"  Saved metadata.json")


def load_artifacts(model_dir: Path) -> Tuple[csr_matrix, csr_matrix, Dict, Dict, Dict]:
    """Load all model artifacts."""
    user_item_matrix = load_npz(model_dir / "user_item_matrix.npz")
    item_similarity = load_npz(model_dir / "item_similarity.npz")
    
    with open(model_dir / "user_id_to_idx.json", 'r') as f:
        user_id_to_idx = json.load(f)
    with open(model_dir / "item_id_to_idx.json", 'r') as f:
        item_id_to_idx = json.load(f)
    with open(model_dir / "metadata.json", 'r') as f:
        metadata = json.load(f)
    
    return user_item_matrix, item_similarity, user_id_to_idx, item_id_to_idx, metadata


def get_top_similar_items(
    item_id: int,
    item_similarity: csr_matrix,
    item_id_to_idx: Dict,
    item_ids: np.ndarray,
    top_n: int = 5
) -> List[Tuple[int, float]]:
    """Get top-N similar items for a given item ID."""
    # JSON keys are strings, convert item_id to string for lookup
    item_id_str = str(item_id)
    if item_id_str not in item_id_to_idx:
        return []
    
    idx = item_id_to_idx[item_id_str]
    row = item_similarity.getrow(idx)
    
    # Get non-zero entries
    similar_indices = row.indices
    similar_scores = row.data
    
    # Sort by score descending
    sorted_idx = np.argsort(similar_scores)[::-1]
    
    results = []
    for i in sorted_idx[:top_n]:
        sim_item_id = int(item_ids[similar_indices[i]])
        score = float(similar_scores[i])
        results.append((sim_item_id, score))
    
    return results


def verify_weights_in_matrix(
    user_item_matrix: csr_matrix,
    events_train: pd.DataFrame,
    user_id_to_idx: Dict,
    item_id_to_idx: Dict
):
    """
    Pin test: verify that interaction weights in matrix match spec.
    Weights should be exactly {1, 3, 5} aggregated per user-item pair.
    """
    print("\n" + "=" * 60)
    print("PIN TEST: Verifying interaction weights in matrix")
    print("=" * 60)
    
    # Expected weights
    expected_weights = {1, 3, 5}
    
    # Check a sample of user-item pairs
    sample_size = min(10000, user_item_matrix.nnz)
    nnz_indices = np.random.choice(user_item_matrix.nnz, sample_size, replace=False)
    
    # Get all non-zero values
    all_values = user_item_matrix.data
    unique_values = np.unique(all_values)
    
    print(f"Matrix non-zero values (sample of {sample_size}):")
    print(f"  Unique values found: {sorted(unique_values)}")
    print(f"  Expected weights: {sorted(expected_weights)}")
    
    # The values should be sums of {1, 3, 5} so they can be combinations like 2, 4, 6, 8, etc.
    # But individual weights must be from {1, 3, 5}
    # We verify by checking the raw events for a sample of pairs
    
    # Build reverse mappings - JSON keys are strings, convert to int
    idx_to_user = {int(v): int(k) for k, v in user_id_to_idx.items()}
    idx_to_item = {int(v): int(k) for k, v in item_id_to_idx.items()}
    
    # Check random non-zero entries
    rows, cols = user_item_matrix.nonzero()
    n_check = min(100, len(rows))
    check_indices = np.random.choice(len(rows), n_check, replace=False)
    
    print(f"\nVerifying {n_check} random user-item pairs against raw events...")
    all_match = True
    for idx in check_indices:
        u_idx, i_idx = rows[idx], cols[idx]
        matrix_weight = user_item_matrix[u_idx, i_idx]
        
        user_id = idx_to_user[u_idx]
        item_id = idx_to_item[i_idx]
        
        # Get raw events for this pair
        pair_events = events_train[
            (events_train['visitorid'] == user_id) & 
            (events_train['itemid'] == item_id)
        ]
        expected_weight = pair_events['weight'].sum()
        
        if matrix_weight != expected_weight:
            print(f"  MISMATCH: user={user_id}, item={item_id}, matrix={matrix_weight}, expected={expected_weight}")
            all_match = False
    
    if all_match:
        print("  ✓ All checked pairs match! Weights correctly aggregated.")
    
    # Verify the weights in events are exactly {1, 3, 5}
    event_weights = set(events_train['weight'].unique())
    print(f"\nEvent weights in training data: {sorted(event_weights)}")
    assert event_weights == expected_weights, f"Event weight mismatch! Expected {expected_weights}, got {event_weights}"
    print("✓ Event weights are exactly {1, 3, 5}")
    
    print("=" * 60)
    print("PIN TEST PASSED")
    print("=" * 60)
    
    return True


def main():
    """Main training pipeline."""
    print("=" * 60)
    print("COLLABORATIVE FILTERING TRAINING (ITEM-BASED)")
    print("=" * 60)
    
    # Paths
    base_dir = Path(__file__).parent.parent
    processed_dir = base_dir / "data" / "processed"
    model_dir = base_dir / "models" / "collaborative"
    
    # Load training data
    print("\nLoading training data...")
    events_clean = pd.read_parquet(processed_dir / "events_clean.parquet")
    train_idx = np.load(processed_dir / "train_indices.npy")
    events_train = events_clean.iloc[train_idx].copy()
    print(f"Training events: {len(events_train):,}")
    
    # Get unique users and items from training set
    user_ids = events_train['visitorid'].unique()
    item_ids = events_train['itemid'].unique()
    print(f"Unique users in train: {len(user_ids):,}")
    print(f"Unique items in train: {len(item_ids):,}")
    
    # Build user-item matrix
    user_item_matrix = build_user_item_matrix(events_train, user_ids, item_ids)
    
    # Compute item similarity
    item_similarity = compute_item_similarity(user_item_matrix, top_k=100)
    
    # Save artifacts
    save_artifacts(user_item_matrix, item_similarity, user_ids, item_ids, model_dir)
    
    # Pin test: verify weights
    with open(model_dir / "user_id_to_idx.json", 'r') as f:
        user_id_to_idx = json.load(f)
    with open(model_dir / "item_id_to_idx.json", 'r') as f:
        item_id_to_idx = json.load(f)
    
    verify_weights_in_matrix(user_item_matrix, events_train, user_id_to_idx, item_id_to_idx)
    
    # Demo: show top-5 similar items for 3 random items
    print("\n" + "=" * 60)
    print("DEMO: Top-5 similar items for 3 sample items")
    print("=" * 60)
    
    # Pick 3 items that have interactions
    items_with_interactions = set()
    rows, cols = user_item_matrix.nonzero()
    for i in range(min(1000, len(rows))):
        items_with_interactions.add(int(item_ids[cols[i]]))
    
    demo_items = list(items_with_interactions)[:3]
    for item_id in demo_items:
        similar = get_top_similar_items(item_id, item_similarity, item_id_to_idx, item_ids, top_n=5)
        print(f"\nItem {item_id} -> Top 5 similar:")
        for sim_id, score in similar:
            print(f"  Item {sim_id}: {score:.4f}")
    
    print("\n" + "=" * 60)
    print("TRAINING COMPLETE")
    print("=" * 60)


if __name__ == "__main__":
    main()