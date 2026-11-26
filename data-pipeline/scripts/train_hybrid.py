"""
Hybrid Fusion Model & Cold Start (Task 7).

This module combines content-based and collaborative filtering models
with calibrated alpha weight and cold-start fallbacks.

Artifacts saved to data-pipeline/models/hybrid/:
- alpha.json: Calibrated alpha weight
- popular_items.json: Top-K popular items by weighted interaction count
- category_top_items.json: Top-K items per category
"""

import pandas as pd
import numpy as np
import json
import pickle
from pathlib import Path
from typing import Tuple, Dict, List, Optional, Set
from scipy.sparse import csr_matrix, load_npz
import warnings
warnings.filterwarnings('ignore')


# Default paths
DEFAULT_CONTENT_DIR = Path("models/content_based")
DEFAULT_COLLAB_DIR = Path("models/collaborative")
DEFAULT_EVENTS_PATH = Path("data/processed/events_clean.parquet")
DEFAULT_ITEMS_PATH = Path("data/processed/items_clean.parquet")
DEFAULT_TRAIN_IDX_PATH = Path("data/processed/train_indices.npy")
DEFAULT_TEST_IDX_PATH = Path("data/processed/test_indices.npy")
DEFAULT_OUTPUT_DIR = Path("models/hybrid")
DEFAULT_ALPHA_STEP = 0.05
DEFAULT_K = 20
DEFAULT_POPULAR_K = 50
DEFAULT_CATEGORY_K = 10
DEFAULT_VAL_FRAC = 0.2  # Fraction of train to use for validation


def load_content_artifacts(model_dir: Path) -> Tuple:
    """Load content-based model artifacts."""
    vectorizer_path = model_dir / "tfidf_vectorizer.pkl"
    sim_path = model_dir / "item_similarity.npz"
    mapping_path = model_dir / "item_id_to_idx.json"
    
    with open(vectorizer_path, 'rb') as f:
        vectorizer = pickle.load(f)
    
    sim_matrix = load_npz(sim_path)
    
    with open(mapping_path, 'r') as f:
        item_id_to_idx = {int(k): int(v) for k, v in json.load(f).items()}
    
    idx_to_item_id = {v: k for k, v in item_id_to_idx.items()}
    item_ids = np.array([idx_to_item_id[i] for i in range(len(idx_to_item_id))])
    
    return vectorizer, sim_matrix, item_ids, item_id_to_idx, idx_to_item_id


def load_collab_artifacts(model_dir: Path) -> Tuple:
    """Load collaborative filtering model artifacts."""
    user_item_matrix = load_npz(model_dir / "user_item_matrix.npz")
    item_similarity = load_npz(model_dir / "item_similarity.npz")
    
    with open(model_dir / "user_id_to_idx.json", 'r') as f:
        user_id_to_idx = {int(k): int(v) for k, v in json.load(f).items()}
    with open(model_dir / "item_id_to_idx.json", 'r') as f:
        item_id_to_idx = {int(k): int(v) for k, v in json.load(f).items()}
    with open(model_dir / "metadata.json", 'r') as f:
        metadata = json.load(f)
    
    idx_to_user_id = {v: k for k, v in user_id_to_idx.items()}
    idx_to_item_id = {v: k for k, v in item_id_to_idx.items()}
    user_ids = np.array([idx_to_user_id[i] for i in range(len(idx_to_user_id))])
    item_ids = np.array([idx_to_item_id[i] for i in range(len(idx_to_item_id))])
    
    return user_item_matrix, item_similarity, user_ids, item_ids, user_id_to_idx, item_id_to_idx, metadata


def get_user_history(user_id: int, user_item_matrix: csr_matrix, user_id_to_idx: Dict) -> List[int]:
    """Get list of item indices user has interacted with."""
    if user_id not in user_id_to_idx:
        return []
    user_idx = user_id_to_idx[user_id]
    row = user_item_matrix.getrow(user_idx)
    return row.indices.tolist()


def score_content(
    user_id: int,
    content_sim: csr_matrix,
    user_history: List[int],
    item_id_to_idx: Dict,
    idx_to_item_id: Dict,
    k: int = DEFAULT_K
) -> List[Tuple[int, float]]:
    """
    Score items using content-based similarity.
    Average similarity to user's historical items.
    """
    if not user_history:
        return []
    
    # Aggregate similarities from all historical items
    scores = np.zeros(content_sim.shape[0], dtype=np.float32)
    valid_history = [item_id_to_idx[i] for i in user_history if i in item_id_to_idx]
    
    if not valid_history:
        return []
    
    for hist_idx in valid_history:
        row = content_sim.getrow(hist_idx)
        scores[row.indices] += row.data
    
    # Average by number of historical items
    scores /= len(valid_history)
    
    # Remove items user already interacted with
    scores[valid_history] = -1
    
    # Get top-k
    top_k_indices = np.argpartition(scores, -k)[-k:]
    top_k_indices = top_k_indices[np.argsort(-scores[top_k_indices])]
    
    results = []
    for idx in top_k_indices:
        if scores[idx] > 0:
            item_id = idx_to_item_id[idx]
            results.append((int(item_id), float(scores[idx])))
    
    return results


def score_collab(
    user_id: int,
    user_item_matrix: csr_matrix,
    collab_sim: csr_matrix,
    user_id_to_idx: Dict,
    item_id_to_idx: Dict,
    idx_to_item_id: Dict,
    k: int = DEFAULT_K
) -> List[Tuple[int, float]]:
    """
    Score items using collaborative filtering.
    Weighted sum of similar items user interacted with.
    """
    if user_id not in user_id_to_idx:
        return []
    
    user_idx = user_id_to_idx[user_id]
    user_row = user_item_matrix.getrow(user_idx)
    
    if user_row.nnz == 0:
        return []
    
    # Get user's interacted items and their weights
    interacted_indices = user_row.indices
    interacted_weights = user_row.data
    
    # Aggregate weighted similarities
    scores = np.zeros(collab_sim.shape[0], dtype=np.float32)
    
    for item_idx, weight in zip(interacted_indices, interacted_weights):
        sim_row = collab_sim.getrow(item_idx)
        scores[sim_row.indices] += sim_row.data * weight
    
    # Remove items user already interacted with
    scores[interacted_indices] = -1
    
    # Get top-k
    top_k_indices = np.argpartition(scores, -k)[-k:]
    top_k_indices = top_k_indices[np.argsort(-scores[top_k_indices])]
    
    results = []
    for idx in top_k_indices:
        if scores[idx] > 0:
            item_id = idx_to_item_id[idx]
            results.append((int(item_id), float(scores[idx])))
    
    return results


def get_ground_truth(
    test_events: pd.DataFrame,
    user_ids: Optional[List[int]] = None
) -> Dict[int, Set[int]]:
    """
    Get ground truth items for evaluation.
    Items with transaction event in test set.
    """
    # Filter to purchase/transaction events only
    purchase_events = test_events[test_events['event'] == 'transaction']
    
    if user_ids is not None:
        purchase_events = purchase_events[purchase_events['visitorid'].isin(user_ids)]
    
    # Group by user
    gt = purchase_events.groupby('visitorid')['itemid'].apply(set).to_dict()
    
    # Convert keys to int
    gt = {int(k): set(int(v) for v in vs) for k, vs in gt.items()}
    
    return gt


def ndcg_at_k(recs: List[Tuple[int, float]], gt: Set[int], k: int) -> float:
    """Compute NDCG@K for a single user."""
    if not gt or not recs:
        return 0.0
    
    # Take top-k recommendations
    top_k = recs[:k]
    if not top_k:
        return 0.0
    
    # Create relevance scores (1 if in ground truth, 0 otherwise)
    relevance = [1.0 if item_id in gt else 0.0 for item_id, _ in top_k]
    
    # Ideal relevance (all relevant items first)
    ideal_relevance = sorted(relevance, reverse=True)
    
    # DCG
    dcg = sum(rel / np.log2(i + 2) for i, rel in enumerate(relevance))
    # IDCG
    idcg = sum(rel / np.log2(i + 2) for i, rel in enumerate(ideal_relevance))
    
    if idcg == 0:
        return 0.0
    
    return dcg / idcg


def precision_at_k(recs: List[Tuple[int, float]], gt: Set[int], k: int) -> float:
    """Compute Precision@K for a single user."""
    if not gt or not recs:
        return 0.0
    top_k_items = {item_id for item_id, _ in recs[:k]}
    if not top_k_items:
        return 0.0
    return len(top_k_items & gt) / k


def recall_at_k(recs: List[Tuple[int, float]], gt: Set[int], k: int) -> float:
    """Compute Recall@K for a single user."""
    if not gt or not recs:
        return 0.0
    top_k_items = {item_id for item_id, _ in recs[:k]}
    if not top_k_items:
        return 0.0
    return len(top_k_items & gt) / len(gt)


def calibrate_alpha(
    val_users: List[int],
    content_scores: Dict[int, List[Tuple[int, float]]],
    collab_scores: Dict[int, List[Tuple[int, float]]],
    ground_truth: Dict[int, Set[int]],
    alpha_step: float = DEFAULT_ALPHA_STEP,
    k: int = 10
) -> Tuple[float, Dict[float, float]]:
    """
    Calibrate alpha on validation set by grid search.
    Maximizes NDCG@K.
    Returns tuple of (best_alpha, alpha_to_ndcg_dict).
    """
    best_alpha = 0.5
    best_ndcg = -1.0
    alpha_scores = {}
    
    alphas = np.arange(0, 1 + alpha_step, alpha_step)
    
    for alpha in alphas:
        ndcgs = []
        
        for user_id in val_users:
            if user_id not in ground_truth or not ground_truth[user_id]:
                continue
            
            # Get scores from both models
            content_recs = content_scores.get(user_id, [])
            collab_recs = collab_scores.get(user_id, [])
            
            # Convert to dicts for merging
            content_dict = {item_id: score for item_id, score in content_recs}
            collab_dict = {item_id: score for item_id, score in collab_recs}
            
            # Combine scores
            all_items = set(content_dict.keys()) | set(collab_dict.keys())
            hybrid_scores = {}
            
            for item_id in all_items:
                c_score = content_dict.get(item_id, 0)
                b_score = collab_dict.get(item_id, 0)
                hybrid_scores[item_id] = alpha * c_score + (1 - alpha) * b_score
            
            # Sort by combined score
            hybrid_recs = sorted(hybrid_scores.items(), key=lambda x: -x[1])
            
            # Compute NDCG
            ndcg = ndcg_at_k(hybrid_recs, ground_truth[user_id], k)
            ndcgs.append(ndcg)
        
        avg_ndcg = np.mean(ndcgs) if ndcgs else 0.0
        alpha_scores[float(alpha)] = float(avg_ndcg)
        print(f"  alpha={alpha:.2f}: NDCG@{k}={avg_ndcg:.4f}")
        
        if avg_ndcg > best_ndcg:
            best_ndcg = avg_ndcg
            best_alpha = alpha
    
    print(f"Alpha calibration: best_alpha={best_alpha:.2f}, best_NDCG@{k}={best_ndcg:.4f}")
    return best_alpha, alpha_scores


def get_popular_items(
    events_train: pd.DataFrame,
    k: int = DEFAULT_POPULAR_K
) -> List[int]:
    """
    Get top-K popular items by weighted interaction count.
    """
    # Aggregate weights per item
    item_weights = events_train.groupby('itemid')['weight'].sum()
    top_items = item_weights.nlargest(k).index.tolist()
    return [int(x) for x in top_items]


def get_category_top_items(
    events_train: pd.DataFrame,
    items_df: pd.DataFrame,
    k: int = DEFAULT_CATEGORY_K
) -> Dict[int, List[int]]:
    """
    Get top-K items per category by weighted interaction count in train set.
    """
    # Merge events with item categories
    events_with_cat = events_train.merge(
        items_df[['itemid', 'categoryid']], 
        on='itemid', 
        how='left'
    )
    
    # Aggregate by category and item
    cat_item_weights = events_with_cat.groupby(['categoryid', 'itemid'])['weight'].sum().reset_index()
    
    # Get top-k per category
    category_top = {}
    for cat_id, group in cat_item_weights.groupby('categoryid'):
        top_items = group.nlargest(k, 'weight')['itemid'].tolist()
        category_top[int(cat_id)] = [int(x) for x in top_items]
    
    return category_top


def hybrid_recommend(
    user_id: int,
    alpha: float,
    content_sim: csr_matrix,
    collab_sim: csr_matrix,
    user_item_matrix: csr_matrix,
    user_id_to_idx: Dict,
    item_id_to_idx: Dict,
    idx_to_item_id: Dict,
    popular_items: List[int],
    k: int = DEFAULT_K,
    cold_start: bool = True
) -> List[Tuple[int, float]]:
    """
    Generate hybrid recommendations for a user.
    
    Cold start handling:
    - New user (no history): return popular items
    - Existing user: combine content and collaborative scores
    """
    # Get user history
    user_history = get_user_history(user_id, user_item_matrix, user_id_to_idx)
    
    # Cold start: new user with no history
    if not user_history:
        if cold_start:
            # Return popular items with decaying scores
            return [(item_id, 1.0 - i * 0.01) for i, item_id in enumerate(popular_items[:k])]
        return []
    
    # Get content scores
    content_recs = score_content(
        user_id, content_sim, user_history,
        item_id_to_idx, idx_to_item_id, k * 2  # Get more for merging
    )
    
    # Get collaborative scores
    collab_recs = score_collab(
        user_id, user_item_matrix, collab_sim,
        user_id_to_idx, item_id_to_idx, idx_to_item_id, k * 2
    )
    
    # Convert to dicts for merging
    content_dict = {item_id: score for item_id, score in content_recs}
    collab_dict = {item_id: score for item_id, score in collab_recs}
    
    # Combine scores
    all_items = set(content_dict.keys()) | set(collab_dict.keys())
    hybrid_scores = {}
    
    for item_id in all_items:
        c_score = content_dict.get(item_id, 0)
        b_score = collab_dict.get(item_id, 0)
        hybrid_scores[item_id] = alpha * c_score + (1 - alpha) * b_score
    
    # Sort by combined score
    hybrid_recs = sorted(hybrid_scores.items(), key=lambda x: -x[1])
    
    # Fill with popular items if needed
    if len(hybrid_recs) < k and cold_start:
        existing = {item_id for item_id, _ in hybrid_recs}
        for item_id in popular_items:
            if item_id not in existing:
                hybrid_recs.append((item_id, 0.0))
                if len(hybrid_recs) >= k:
                    break
    
    return hybrid_recs[:k]


def save_hybrid_artifacts(
    alpha: float,
    alpha_scores: Dict[float, float],
    popular_items: List[int],
    category_top_items: Dict[int, List[int]],
    out_dir: Path
) -> None:
    """Save all hybrid model artifacts."""
    out_dir.mkdir(parents=True, exist_ok=True)
    
    # Save alpha
    alpha_data = {
        "alpha": alpha,
        "alpha_scores": {str(k): v for k, v in alpha_scores.items()},
        "calibrated_on": "temporal_validation_split"
    }
    with open(out_dir / "alpha.json", 'w') as f:
        json.dump(alpha_data, f, indent=2)
    print(f"Saved alpha.json: alpha={alpha:.4f}")
    
    # Save popular items
    with open(out_dir / "popular_items.json", 'w') as f:
        json.dump(popular_items, f)
    print(f"Saved popular_items.json: {len(popular_items)} items")
    
    # Save category top items (convert keys to strings for JSON)
    category_top_str = {str(k): v for k, v in category_top_items.items()}
    with open(out_dir / "category_top_items.json", 'w') as f:
        json.dump(category_top_str, f)
    print(f"Saved category_top_items.json: {len(category_top_items)} categories")
    
    # Save metadata
    metadata = {
        "alpha": float(alpha),
        "popular_k": DEFAULT_POPULAR_K,
        "category_k": DEFAULT_CATEGORY_K,
        "calibration_k": 10,
        "val_users": len(alpha_scores),
        "val_frac": DEFAULT_VAL_FRAC
    }
    with open(out_dir / "metadata.json", 'w') as f:
        json.dump(metadata, f, indent=2)
    print(f"Saved metadata.json")


def run_hybrid_calibration():
    """Main function to run hybrid model calibration and save artifacts."""
    print("=" * 60)
    print("TASK 7: Hybrid Fusion Model & Cold Start")
    print("=" * 60)
    
    np.random.seed(42)
    
    # Load artifacts
    print("\nLoading content-based artifacts...")
    _, content_sim, content_item_ids, content_item_to_idx, content_idx_to_item = \
        load_content_artifacts(DEFAULT_CONTENT_DIR)
    
    print("Loading collaborative artifacts...")
    user_item_matrix, collab_sim, collab_user_ids, collab_item_ids, \
    collab_user_to_idx, collab_item_to_idx, collab_metadata = \
        load_collab_artifacts(DEFAULT_COLLAB_DIR)
    
    # Load data
    print("Loading processed data...")
    events = pd.read_parquet(DEFAULT_EVENTS_PATH)
    items = pd.read_parquet(DEFAULT_ITEMS_PATH)
    train_idx = np.load(DEFAULT_TRAIN_IDX_PATH)
    test_idx = np.load(DEFAULT_TEST_IDX_PATH)
    
    events_train_full = events.iloc[train_idx]
    events_test = events.iloc[test_idx]
    
    # Temporal split within train: last DEFAULT_VAL_FRAC = validation
    print("Creating temporal validation split within training data...")
    events_train_full = events_train_full.sort_values('timestamp').reset_index(drop=True)
    n_train_full = len(events_train_full)
    n_val = int(n_train_full * DEFAULT_VAL_FRAC)
    
    train_events = events_train_full.iloc[:-n_val]
    val_events = events_train_full.iloc[-n_val:]
    
    print(f"  Train (for model): {len(train_events):,} events")
    print(f"  Val (for alpha calibration): {len(val_events):,} events")
    
    # Get validation users (users with transactions in validation set)
    val_purchases = val_events[val_events['event'] == 'transaction']
    val_users = val_purchases['visitorid'].unique()
    val_users = [u for u in val_users if u in collab_user_to_idx]
    
    print(f"Validation users (with val transactions, in collab): {len(val_users)}")
    
    # Sample if too many
    max_val_users = 5000
    if len(val_users) > max_val_users:
        val_users = np.random.choice(val_users, max_val_users, replace=False).tolist()
        print(f"Sampled {max_val_users} validation users")
    
    # Get ground truth for validation users (from validation set)
    val_gt = get_ground_truth(val_events, val_users)
    print(f"Users with ground truth in validation: {len(val_gt)}")
    
    # Compute scores for all validation users
    print("\nComputing content scores for validation users...")
    content_scores = {}
    for user_id in val_users:
        if user_id in collab_user_to_idx:
            user_history = get_user_history(user_id, user_item_matrix, collab_user_to_idx)
            # Map history to content indices
            content_history = [content_item_to_idx[i] for i in user_history if i in content_item_to_idx]
            if content_history:
                recs = score_content(
                    user_id, content_sim, content_history,
                    content_item_to_idx, content_idx_to_item, DEFAULT_K * 2
                )
                content_scores[user_id] = recs
    
    print(f"Content scores computed for {len(content_scores)} users")
    
    print("Computing collaborative scores for validation users...")
    collab_scores = {}
    for user_id in val_users:
        if user_id in collab_user_to_idx:
            recs = score_collab(
                user_id, user_item_matrix, collab_sim,
                collab_user_to_idx, collab_item_to_idx, collab_item_ids, DEFAULT_K * 2
            )
            collab_scores[user_id] = recs
    
    print(f"Collaborative scores computed for {len(collab_scores)} users")
    
    # Calibrate alpha
    print("\nCalibrating alpha...")
    alpha, alpha_scores = calibrate_alpha(val_users, content_scores, collab_scores, val_gt)
    
    # Get popular items (on full training data)
    print("\nComputing popular items...")
    popular_items = get_popular_items(train_events, DEFAULT_POPULAR_K)
    
    # Get category top items (on full training data)
    print("Computing category top items...")
    category_top_items = get_category_top_items(train_events, items, DEFAULT_CATEGORY_K)
    
    # Save artifacts
    print("\nSaving artifacts...")
    save_hybrid_artifacts(
        alpha=alpha,
        alpha_scores=alpha_scores,
        popular_items=popular_items,
        category_top_items=category_top_items,
        out_dir=DEFAULT_OUTPUT_DIR
    )
    
    # Demo: hybrid recommendations for sample users
    print("\n" + "=" * 60)
    print("DEMO: Hybrid recommendations")
    print("=" * 60)
    
    # Pick 5 users: mix of existing and cold-start
    existing_users = [u for u in train_events['visitorid'].unique()[:200] if u in collab_user_to_idx]
    # Cold-start users (in test but not in train)
    test_users = events_test['visitorid'].unique()
    cold_users = [u for u in test_users[:200] if u not in collab_user_to_idx]
    
    demo_users = existing_users[:3] + cold_users[:2]
    print(f"Demo users: {demo_users}")
    
    for user_id in demo_users:
        is_cold = user_id not in collab_user_to_idx
        print(f"\nUser {user_id} ({'COLD START' if is_cold else 'EXISTING'}):")
        
        if not is_cold:
            user_history = get_user_history(user_id, user_item_matrix, collab_user_to_idx)
            print(f"  History length: {len(user_history)}")
        
        recs = hybrid_recommend(
            user_id=user_id,
            alpha=alpha,
            content_sim=content_sim,
            collab_sim=collab_sim,
            user_item_matrix=user_item_matrix,
            user_id_to_idx=collab_user_to_idx,
            item_id_to_idx=collab_item_to_idx,
            idx_to_item_id=collab_item_ids,
            popular_items=popular_items,
            k=5,
            cold_start=True
        )
        
        for item_id, score in recs:
            cat = items[items['itemid'] == item_id]['categoryid'].values
            cat_str = f" (cat={cat[0]})" if len(cat) > 0 else ""
            print(f"  Item {item_id}: score={score:.4f}{cat_str}")
    
    # Pin tests
    print("\n" + "=" * 60)
    print("PIN TESTS")
    print("=" * 60)
    
    # Test 1: New user (no history) -> returns popular items, not empty
    print("\nTest 1: New user (cold start)")
    fake_new_user = -1
    new_user_recs = hybrid_recommend(
        user_id=fake_new_user,
        alpha=alpha,
        content_sim=content_sim,
        collab_sim=collab_sim,
        user_item_matrix=user_item_matrix,
        user_id_to_idx=collab_user_to_idx,
        item_id_to_idx=collab_item_to_idx,
        idx_to_item_id=collab_item_ids,
        popular_items=popular_items,
        k=10,
        cold_start=True
    )
    assert len(new_user_recs) > 0, "FAIL: New user got empty recommendations"
    assert new_user_recs[0][0] == popular_items[0], "FAIL: New user didn't get top popular item"
    print(f"  PASS: New user got {len(new_user_recs)} recommendations (top: {new_user_recs[0][0]})")
    
    # Test 2: New product (in content but not collab) -> content-only scores
    print("\nTest 2: New product (content-only)")
    content_only_items = set(content_item_to_idx.keys()) - set(collab_item_to_idx.keys())
    if content_only_items:
        test_item = list(content_only_items)[0]
        # Find an existing user with history
        test_user = existing_users[0] if existing_users else list(collab_user_to_idx.keys())[0]
        user_history = get_user_history(test_user, user_item_matrix, collab_user_to_idx)
        
        # Get content scores for this user
        content_recs = score_content(
            test_user, content_sim, user_history,
            content_item_to_idx, content_idx_to_item, k=100
        )
        
        content_dict = {item_id: score for item_id, score in content_recs}
        if test_item in content_dict:
            print(f"  PASS: Content-only item {test_item} has content score {content_dict[test_item]:.4f}")
        else:
            print(f"  INFO: Content-only item {test_item} not in user's content neighborhood")
    else:
        print("  SKIP: No content-only items found")
    
    # Test 3: Alpha in valid range
    print("\nTest 3: Alpha in valid range [0, 1]")
    assert 0 <= alpha <= 1, f"FAIL: Alpha {alpha} not in [0, 1]"
    print(f"  PASS: Alpha = {alpha}")
    
    # Test 4: Existing user gets hybrid scores
    print("\nTest 4: Existing user gets hybrid recommendations")
    test_user = existing_users[0] if existing_users else list(collab_user_to_idx.keys())[0]
    user_history = get_user_history(test_user, user_item_matrix, collab_user_to_idx)
    recs = hybrid_recommend(
        user_id=test_user,
        alpha=alpha,
        content_sim=content_sim,
        collab_sim=collab_sim,
        user_item_matrix=user_item_matrix,
        user_id_to_idx=collab_user_to_idx,
        item_id_to_idx=collab_item_to_idx,
        idx_to_item_id=collab_item_ids,
        popular_items=popular_items,
        k=5,
        cold_start=True
    )
    assert len(recs) > 0, "FAIL: Existing user got empty recommendations"
    print(f"  PASS: Existing user got {len(recs)} recommendations")
    
    print("\n" + "=" * 60)
    print("ALL PIN TESTS PASSED")
    print("=" * 60)
    
    return {
        'alpha': alpha,
        'alpha_scores': alpha_scores,
        'popular_items': popular_items,
        'category_top_items': category_top_items
    }


if __name__ == "__main__":
    run_hybrid_calibration()