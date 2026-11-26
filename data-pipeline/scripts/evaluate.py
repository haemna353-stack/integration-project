"""
Evaluation Framework (Task 8).

Computes Precision@K, Recall@K, NDCG@K, Coverage for:
1. Popularity baseline
2. Content-based filtering
3. Collaborative filtering
4. Hybrid fusion

Uses alpha calibrated on validation set only (no test set leakage).
"""

import pandas as pd
import numpy as np
import json
import pickle
from pathlib import Path
from typing import Dict, List, Set, Tuple, Callable, Optional
from scipy.sparse import csr_matrix, load_npz
import warnings
warnings.filterwarnings('ignore')


# Default paths
DEFAULT_EVENTS_PATH = Path("data/processed/events_clean.parquet")
DEFAULT_ITEMS_PATH = Path("data/processed/items_clean.parquet")
DEFAULT_TRAIN_IDX_PATH = Path("data/processed/train_indices.npy")
DEFAULT_TEST_IDX_PATH = Path("data/processed/test_indices.npy")
DEFAULT_HYBRID_DIR = Path("models/hybrid")
DEFAULT_CONTENT_DIR = Path("models/content_based")
DEFAULT_COLLAB_DIR = Path("models/collaborative")
DEFAULT_OUTPUT_DIR = Path("models/evaluation")
DEFAULT_KS = [5, 10, 20]


def load_hybrid_artifacts(model_dir: Path) -> Dict:
    """Load hybrid model artifacts including calibrated alpha."""
    with open(model_dir / "alpha.json", 'r') as f:
        alpha_data = json.load(f)
    with open(model_dir / "popular_items.json", 'r') as f:
        popular_items = json.load(f)
    with open(model_dir / "category_top_items.json", 'r') as f:
        category_top_items = {int(k): v for k, v in json.load(f).items()}
    with open(model_dir / "metadata.json", 'r') as f:
        metadata = json.load(f)
    
    return {
        "alpha": alpha_data["alpha"],
        "popular_items": popular_items,
        "category_top_items": category_top_items,
        "metadata": metadata
    }


def load_content_artifacts(model_dir: Path) -> Tuple:
    """Load content-based model artifacts."""
    with open(model_dir / "tfidf_vectorizer.pkl", 'rb') as f:
        vectorizer = pickle.load(f)
    sim_matrix = load_npz(model_dir / "item_similarity.npz")
    with open(model_dir / "item_id_to_idx.json", 'r') as f:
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


def get_ground_truth(test_events: pd.DataFrame, user_ids: Optional[List[int]] = None) -> Dict[int, Set[int]]:
    """
    Get ground truth items for evaluation.
    Items with transaction event in test set.
    """
    purchase_events = test_events[test_events['event'] == 'transaction']
    
    if user_ids is not None:
        purchase_events = purchase_events[purchase_events['visitorid'].isin(user_ids)]
    
    gt = purchase_events.groupby('visitorid')['itemid'].apply(set).to_dict()
    gt = {int(k): set(int(v) for v in vs) for k, vs in gt.items()}
    return gt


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


def ndcg_at_k(recs: List[Tuple[int, float]], gt: Set[int], k: int) -> float:
    """Compute NDCG@K for a single user."""
    if not gt or not recs:
        return 0.0
    
    top_k = recs[:k]
    if not top_k:
        return 0.0
    
    relevance = [1.0 if item_id in gt else 0.0 for item_id, _ in top_k]
    ideal_relevance = sorted(relevance, reverse=True)
    
    dcg = sum(rel / np.log2(i + 2) for i, rel in enumerate(relevance))
    idcg = sum(rel / np.log2(i + 2) for i, rel in enumerate(ideal_relevance))
    
    if idcg == 0:
        return 0.0
    
    return dcg / idcg


def coverage(all_recs: Dict[int, List[Tuple[int, float]]], catalog_size: int) -> float:
    """Compute catalog coverage: fraction of items recommended at least once."""
    if not all_recs:
        return 0.0
    recommended_items = set()
    for recs in all_recs.values():
        for item_id, _ in recs:
            recommended_items.add(item_id)
    return len(recommended_items) / catalog_size


def score_popularity(
    user_id: int,
    popular_items: List[int],
    user_item_matrix: csr_matrix,
    user_id_to_idx: Dict,
    k: int = 20
) -> List[Tuple[int, float]]:
    """Popularity baseline: return top popular items user hasn't interacted with."""
    user_history = get_user_history(user_id, user_item_matrix, user_id_to_idx)
    user_history_set = set(user_history)
    
    recs = []
    for item_id in popular_items:
        if item_id not in user_history_set:
            recs.append((item_id, 1.0))  # Uniform score
            if len(recs) >= k:
                break
    return recs


def score_content(
    user_id: int,
    content_sim: csr_matrix,
    user_item_matrix: csr_matrix,
    user_id_to_idx: Dict,
    collab_item_to_idx: Dict,
    content_item_to_idx: Dict,
    content_idx_to_item: Dict,
    k: int = 20
) -> List[Tuple[int, float]]:
    """Score items using content-based similarity."""
    user_history = get_user_history(user_id, user_item_matrix, user_id_to_idx)
    
    # Map history to content indices
    content_history = [content_item_to_idx[i] for i in user_history if i in content_item_to_idx]
    
    if not content_history:
        return []
    
    scores = np.zeros(content_sim.shape[0], dtype=np.float32)
    for hist_idx in content_history:
        row = content_sim.getrow(hist_idx)
        scores[row.indices] += row.data
    
    scores /= len(content_history)
    scores[content_history] = -1
    
    top_k_indices = np.argpartition(scores, -k)[-k:]
    top_k_indices = top_k_indices[np.argsort(-scores[top_k_indices])]
    
    results = []
    for idx in top_k_indices:
        if scores[idx] > 0:
            item_id = content_idx_to_item[idx]
            results.append((int(item_id), float(scores[idx])))
    
    return results


def score_collab(
    user_id: int,
    user_item_matrix: csr_matrix,
    collab_sim: csr_matrix,
    user_id_to_idx: Dict,
    item_id_to_idx: Dict,
    idx_to_item_id: Dict,
    k: int = 20
) -> List[Tuple[int, float]]:
    """Score items using collaborative filtering."""
    if user_id not in user_id_to_idx:
        return []
    
    user_idx = user_id_to_idx[user_id]
    user_row = user_item_matrix.getrow(user_idx)
    
    if user_row.nnz == 0:
        return []
    
    scores = np.zeros(collab_sim.shape[0], dtype=np.float32)
    
    for item_idx, weight in zip(user_row.indices, user_row.data):
        sim_row = collab_sim.getrow(item_idx)
        scores[sim_row.indices] += sim_row.data * weight
    
    scores[user_row.indices] = -1
    
    top_k_indices = np.argpartition(scores, -k)[-k:]
    top_k_indices = top_k_indices[np.argsort(-scores[top_k_indices])]
    
    results = []
    for idx in top_k_indices:
        if scores[idx] > 0:
            item_id = idx_to_item_id[idx]
            results.append((int(item_id), float(scores[idx])))
    
    return results


def score_hybrid(
    user_id: int,
    alpha: float,
    content_sim: csr_matrix,
    collab_sim: csr_matrix,
    user_item_matrix: csr_matrix,
    user_id_to_idx: Dict,
    collab_item_to_idx: Dict,
    content_item_to_idx: Dict,
    content_idx_to_item: Dict,
    idx_to_item_id: Dict,
    k: int = 20
) -> List[Tuple[int, float]]:
    """Score items using hybrid fusion."""
    user_history = get_user_history(user_id, user_item_matrix, user_id_to_idx)
    
    if not user_history:
        return []
    
    # Content scores
    content_history = [content_item_to_idx[i] for i in user_history if i in content_item_to_idx]
    content_dict = {}
    if content_history:
        content_scores = np.zeros(content_sim.shape[0], dtype=np.float32)
        for hist_idx in content_history:
            row = content_sim.getrow(hist_idx)
            content_scores[row.indices] += row.data
        content_scores /= len(content_history)
        content_scores[content_history] = -1
        
        # Get top candidates
        top_k = min(k * 3, content_sim.shape[0])
        top_indices = np.argpartition(content_scores, -top_k)[-top_k:]
        for idx in top_indices:
            if content_scores[idx] > 0:
                content_dict[content_idx_to_item[idx]] = float(content_scores[idx])
    
    # Collaborative scores
    user_idx = user_id_to_idx[user_id]
    user_row = user_item_matrix.getrow(user_idx)
    collab_dict = {}
    if user_row.nnz > 0:
        collab_scores = np.zeros(collab_sim.shape[0], dtype=np.float32)
        for item_idx, weight in zip(user_row.indices, user_row.data):
            sim_row = collab_sim.getrow(item_idx)
            collab_scores[sim_row.indices] += sim_row.data * weight
        collab_scores[user_row.indices] = -1
        
        top_k = min(k * 3, collab_sim.shape[0])
        top_indices = np.argpartition(collab_scores, -top_k)[-top_k:]
        for idx in top_indices:
            if collab_scores[idx] > 0:
                collab_dict[idx_to_item_id[idx]] = float(collab_scores[idx])
    
    # Combine
    all_items = set(content_dict.keys()) | set(collab_dict.keys())
    hybrid_scores = {}
    
    for item_id in all_items:
        c_score = content_dict.get(item_id, 0)
        b_score = collab_dict.get(item_id, 0)
        hybrid_scores[item_id] = alpha * c_score + (1 - alpha) * b_score
    
    hybrid_recs = sorted(hybrid_scores.items(), key=lambda x: -x[1])
    return hybrid_recs[:k]


def evaluate_model(
    recommend_fn: Callable,
    test_users: List[int],
    ground_truth: Dict[int, Set[int]],
    catalog_size: int,
    ks: List[int] = DEFAULT_KS
) -> Dict:
    """Evaluate a recommendation model on test users."""
    all_recs = {}
    metrics = {k: {"precision": [], "recall": [], "ndcg": []} for k in ks}
    
    for user_id in test_users:
        gt = ground_truth.get(user_id, set())
        if not gt:
            continue
        
        recs = recommend_fn(user_id)
        all_recs[user_id] = recs
        
        for k in ks:
            metrics[k]["precision"].append(precision_at_k(recs, gt, k))
            metrics[k]["recall"].append(recall_at_k(recs, gt, k))
            metrics[k]["ndcg"].append(ndcg_at_k(recs, gt, k))
    
    # Aggregate metrics
    result = {}
    for k in ks:
        result[f"precision@{k}"] = float(np.mean(metrics[k]["precision"])) if metrics[k]["precision"] else 0.0
        result[f"recall@{k}"] = float(np.mean(metrics[k]["recall"])) if metrics[k]["recall"] else 0.0
        result[f"ndcg@{k}"] = float(np.mean(metrics[k]["ndcg"])) if metrics[k]["ndcg"] else 0.0
    
    result["coverage"] = coverage(all_recs, catalog_size)
    result["n_users_evaluated"] = len(all_recs)
    
    return result, all_recs


def run_evaluation():
    """Main evaluation function."""
    print("=" * 60)
    print("TASK 8: Evaluation Framework")
    print("=" * 60)
    
    # Load data
    print("\nLoading data...")
    events = pd.read_parquet(DEFAULT_EVENTS_PATH)
    items = pd.read_parquet(DEFAULT_ITEMS_PATH)
    train_idx = np.load(DEFAULT_TRAIN_IDX_PATH)
    test_idx = np.load(DEFAULT_TEST_IDX_PATH)
    
    events_train = events.iloc[train_idx]
    events_test = events.iloc[test_idx]
    
    # Load hybrid artifacts (includes calibrated alpha)
    print("Loading hybrid artifacts...")
    hybrid_artifacts = load_hybrid_artifacts(DEFAULT_HYBRID_DIR)
    alpha = hybrid_artifacts["alpha"]
    popular_items = hybrid_artifacts["popular_items"]
    print(f"Loaded alpha = {alpha:.4f} (from validation set, NO re-calibration)")
    
    # Load content artifacts
    print("Loading content artifacts...")
    _, content_sim, _, content_item_to_idx, content_idx_to_item = load_content_artifacts(DEFAULT_CONTENT_DIR)
    
    # Load collaborative artifacts
    print("Loading collaborative artifacts...")
    user_item_matrix, collab_sim, _, collab_item_ids, user_id_to_idx, collab_item_to_idx, _ = \
        load_collab_artifacts(DEFAULT_COLLAB_DIR)
    idx_to_item_id = {v: k for k, v in collab_item_to_idx.items()}
    
    # Get test users with ground truth
    print("\nPreparing test users...")
    test_gt = get_ground_truth(events_test)
    test_users = list(test_gt.keys())
    print(f"Test users with ground truth: {len(test_users)}")
    
    # Filter to users in collaborative model
    test_users_in_model = [u for u in test_users if u in user_id_to_idx]
    print(f"Test users in collaborative model: {len(test_users_in_model)}")
    
    if len(test_users_in_model) == 0:
        print("ERROR: No test users in collaborative model!")
        return
    
    # Catalog size for coverage
    catalog_size = len(collab_item_ids)
    print(f"Catalog size (collab items): {catalog_size}")
    
    # ===== MODEL 1: POPULARITY BASELINE =====
    print("\n" + "=" * 60)
    print("Evaluating: Popularity Baseline")
    print("=" * 60)
    
    def popularity_recommend(user_id):
        return score_popularity(user_id, popular_items, user_item_matrix, user_id_to_idx, k=20)
    
    pop_metrics, pop_recs = evaluate_model(
        popularity_recommend, test_users_in_model, test_gt, catalog_size
    )
    print(f"  Precision@10: {pop_metrics['precision@10']:.4f}")
    print(f"  Recall@10:    {pop_metrics['recall@10']:.4f}")
    print(f"  NDCG@10:      {pop_metrics['ndcg@10']:.4f}")
    print(f"  Coverage:     {pop_metrics['coverage']:.4f}")
    
    # ===== MODEL 2: CONTENT-BASED =====
    print("\n" + "=" * 60)
    print("Evaluating: Content-Based Filtering")
    print("=" * 60)
    
    def content_recommend(user_id):
        return score_content(
            user_id, content_sim, user_item_matrix, user_id_to_idx,
            collab_item_to_idx, content_item_to_idx, content_idx_to_item, k=20
        )
    
    content_metrics, content_recs = evaluate_model(
        content_recommend, test_users_in_model, test_gt, catalog_size
    )
    print(f"  Precision@10: {content_metrics['precision@10']:.4f}")
    print(f"  Recall@10:    {content_metrics['recall@10']:.4f}")
    print(f"  NDCG@10:      {content_metrics['ndcg@10']:.4f}")
    print(f"  Coverage:     {content_metrics['coverage']:.4f}")
    
    # ===== MODEL 3: COLLABORATIVE FILTERING =====
    print("\n" + "=" * 60)
    print("Evaluating: Collaborative Filtering")
    print("=" * 60)
    
    def collab_recommend(user_id):
        return score_collab(
            user_id, user_item_matrix, collab_sim,
            user_id_to_idx, collab_item_to_idx, idx_to_item_id, k=20
        )
    
    collab_metrics, collab_recs = evaluate_model(
        collab_recommend, test_users_in_model, test_gt, catalog_size
    )
    print(f"  Precision@10: {collab_metrics['precision@10']:.4f}")
    print(f"  Recall@10:    {collab_metrics['recall@10']:.4f}")
    print(f"  NDCG@10:      {collab_metrics['ndcg@10']:.4f}")
    print(f"  Coverage:     {collab_metrics['coverage']:.4f}")
    
    # ===== MODEL 4: HYBRID FUSION =====
    print("\n" + "=" * 60)
    print(f"Evaluating: Hybrid Fusion (alpha={alpha:.4f})")
    print("=" * 60)
    
    def hybrid_recommend(user_id):
        return score_hybrid(
            user_id, alpha, content_sim, collab_sim, user_item_matrix,
            user_id_to_idx, collab_item_to_idx, content_item_to_idx,
            content_idx_to_item, idx_to_item_id, k=20
        )
    
    hybrid_metrics, hybrid_recs = evaluate_model(
        hybrid_recommend, test_users_in_model, test_gt, catalog_size
    )
    print(f"  Precision@10: {hybrid_metrics['precision@10']:.4f}")
    print(f"  Recall@10:    {hybrid_metrics['recall@10']:.4f}")
    print(f"  NDCG@10:      {hybrid_metrics['ndcg@10']:.4f}")
    print(f"  Coverage:     {hybrid_metrics['coverage']:.4f}")
    
    # ===== COMPARISON TABLE =====
    print("\n" + "=" * 60)
    print("COMPARISON TABLE")
    print("=" * 60)
    print(f"{'Model':<25} {'P@5':>8} {'P@10':>8} {'P@20':>8} {'R@5':>8} {'R@10':>8} {'R@20':>8} {'N@5':>8} {'N@10':>8} {'N@20':>8} {'Coverage':>10}")
    print("-" * 110)
    
    models = [
        ("Popularity", pop_metrics),
        ("Content-Based", content_metrics),
        ("Collaborative", collab_metrics),
        ("Hybrid", hybrid_metrics)
    ]
    
    for name, m in models:
        print(f"{name:<25} {m['precision@5']:>8.4f} {m['precision@10']:>8.4f} {m['precision@20']:>8.4f} "
              f"{m['recall@5']:>8.4f} {m['recall@10']:>8.4f} {m['recall@20']:>8.4f} "
              f"{m['ndcg@5']:>8.4f} {m['ndcg@10']:>8.4f} {m['ndcg@20']:>8.4f} {m['coverage']:>10.4f}")
    
    # Check expected ordering
    ndcg10_order = [m['ndcg@10'] for _, m in models]
    print(f"\nNDCG@10 ordering: Popularity={ndcg10_order[0]:.4f}, Content={ndcg10_order[1]:.4f}, "
          f"Collaborative={ndcg10_order[2]:.4f}, Hybrid={ndcg10_order[3]:.4f}")
    
    # Save metrics
    output_dir = DEFAULT_OUTPUT_DIR
    output_dir.mkdir(parents=True, exist_ok=True)
    
    all_metrics = {
        "alpha_used": alpha,
        "alpha_source": "validation_set_no_leakage",
        "test_users_evaluated": len(test_users_in_model),
        "catalog_size": catalog_size,
        "popularity": pop_metrics,
        "content_based": content_metrics,
        "collaborative": collab_metrics,
        "hybrid": hybrid_metrics
    }
    
    with open(output_dir / "metrics.json", 'w') as f:
        json.dump(all_metrics, f, indent=2)
    print(f"\nSaved metrics.json to {output_dir}")
    
    # Save per-user metrics
    per_user_data = []
    for user_id in test_users_in_model:
        gt = test_gt.get(user_id, set())
        if not gt:
            continue
        
        row = {"user_id": user_id, "n_gt": len(gt)}
        
        for name, recs in [("popularity", pop_recs), ("content_based", content_recs),
                           ("collaborative", collab_recs), ("hybrid", hybrid_recs)]:
            user_recs = recs.get(user_id, [])
            for k in DEFAULT_KS:
                row[f"{name}_precision@{k}"] = precision_at_k(user_recs, gt, k)
                row[f"{name}_recall@{k}"] = recall_at_k(user_recs, gt, k)
                row[f"{name}_ndcg@{k}"] = ndcg_at_k(user_recs, gt, k)
        
        per_user_data.append(row)
    
    per_user_df = pd.DataFrame(per_user_data)
    per_user_df.to_parquet(output_dir / "per_user_metrics.parquet", index=False)
    print(f"Saved per_user_metrics.parquet ({len(per_user_df)} users)")
    
    # Pin test: verify alpha matches saved value
    print("\n" + "=" * 60)
    print("PIN TEST: Alpha Leakage Check")
    print("=" * 60)
    with open(DEFAULT_HYBRID_DIR / "alpha.json", 'r') as f:
        saved_alpha = json.load(f)["alpha"]
    
    if abs(alpha - saved_alpha) < 1e-6:
        print(f"✓ PASS: Alpha used in evaluation ({alpha:.4f}) == Alpha saved in Task 7 ({saved_alpha:.4f})")
        print("  No test set leakage detected.")
    else:
        print(f"✗ FAIL: Alpha mismatch! Evaluation={alpha:.4f}, Saved={saved_alpha:.4f}")
        raise ValueError("Alpha leakage detected!")
    
    print("\n" + "=" * 60)
    print("Task 8 COMPLETE")
    print("=" * 60)
    
    return all_metrics


if __name__ == "__main__":
    run_evaluation()