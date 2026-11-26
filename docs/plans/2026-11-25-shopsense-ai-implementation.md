# ShopSense AI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a complete e-commerce platform with hybrid recommendation system (Content-Based + Collaborative Filtering) per the 8-week spec: Next.js/React/TypeScript frontend, FastAPI Python microservice for AI, Supabase (PostgreSQL + Auth) backend, Retailrocket dataset pipeline.

**Architecture:** Modular three-service architecture: (1) Next.js frontend + API Routes orchestrating Supabase for auth/catalog/cart/orders/interactions; (2) FastAPI microservice loading trained models and serving recommendation inferences; (3) Supabase hosting PostgreSQL with 9-table schema, Row Level Security, and Auth. Communication: Frontend → Next.js API Routes → Supabase; Next.js API Routes → FastAPI (user/product IDs) → returns scored product IDs → Next.js API Routes enriches with Supabase metadata → Frontend.

**Tech Stack:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Supabase JS client, FastAPI, Python 3.11+, Pandas, NumPy, Scikit-learn, TF-IDF vectorization, cosine similarity, item-based collaborative filtering, Uvicorn, Vercel (frontend), Supabase Cloud (DB), Python-compatible cloud (FastAPI).

**Spec:** `Cahier_des_Charges_ShopSense_AI_Restructure.docx`

---

## Global Constraints

- **Timeline:** 8 weeks (S1–S8 per spec), two-person team (IA/Data Science + Web Dev)
- **Database:** Exactly 9 tables as specified (USERS, CATEGORIES, PRODUCTS, CARTS, CART_ITEMS, ORDERS, ORDER_ITEMS, INTERACTIONS, RECOMMENDATIONS)
- **Auth:** Supabase Auth with role-based access (Client vs Admin), RLS policies on all tables
- **AI Models:** Content-Based (TF-IDF + cosine), Collaborative (item-based on weighted interaction matrix), Hybrid (α·Content + (1-α)·Collaborative, α calibrated experimentally)
- **Cold Start:** New users → popular items + category picks; new products → Content-Based only; progressive transition to hybrid
- **Evaluation:** Precision@K, Recall@K, NDCG@K, Coverage vs. Popularity baseline
- **Payments:** Simulated only (V1 scope)
- **Deployment:** Vercel (Next.js), Supabase (DB), Python cloud (FastAPI), GitHub CI/CD

---

## Review Focus

These five failure modes are implied by the spec but not fully exercised by individual task tests. Each gets a pinned test in its owning task.

1. **RLS policy bypass** — A client must never read another user's cart, orders, or interactions; an admin must read all. *Pinned in Task 3 (Supabase schema + RLS).*
2. **Recommendation API contract drift** — FastAPI returns product IDs + scores; Next.js API Routes must enrich correctly even when Supabase rows are missing. *Pinned in Task 11 (FastAPI ↔ Next.js integration).*
3. **Cold-start fallback correctness** — New user with zero interactions gets popular items, not an error or empty list; new product gets content-based only. *Pinned in Task 8 (Hybrid engine + cold start).*
4. **Interaction weight fidelity** — View=1, Add-to-cart=3, Purchase=5 must be exactly the weights used in the collaborative matrix; any drift changes model output. *Pinned in Task 6 (Data pipeline + interaction weighting).*
5. **Hybrid α calibration leakage** — α must be selected on validation set only; test set metrics must reflect held-out α. *Pinned in Task 9 (Evaluation framework).*

---

## File Structure Map

```
shopsense-ai/
├── apps/
│   ├── web/                    # Next.js frontend + API Routes
│   │   ├── src/
│   │   │   ├── app/            # App Router pages & API routes
│   │   │   │   ├── (auth)/     # Login, register, password reset
│   │   │   │   ├── (client)/   # Catalog, product, cart, checkout, account
│   │   │   │   ├── (admin)/    # Dashboard, products, orders, users, analytics
│   │   │   │   └── api/        # Next.js API Routes (proxy to FastAPI, Supabase CRUD)
│   │   │   ├── components/     # Shared UI components
│   │   │   ├── lib/            # Supabase client, API clients, utils
│   │   │   ├── hooks/          # React hooks (cart, auth, recommendations)
│   │   │   └── types/          # TypeScript types (mirrors Supabase schema)
│   │   ├── package.json
│   │   ├── tailwind.config.ts
│   │   └── next.config.js
│   │
│   └── recommender/            # FastAPI microservice
│       ├── app/
│       │   ├── main.py         # FastAPI entrypoint
│       │   ├── routes/         # API endpoints (/recommend, /similar, /health)
│       │   ├── services/       # Model loading, inference, caching
│       │   ├── models/         # Pydantic schemas (request/response)
│       │   └── core/           # Config, logging, startup/shutdown
│       ├── models/             # Trained model artifacts (.pkl, .npz)
│       ├── requirements.txt
│       └── Dockerfile
│
├── data-pipeline/              # Retailrocket ETL + model training (Jupyter/Colab + scripts)
│   ├── notebooks/
│   │   ├── 01_eda.ipynb
│   │   ├── 02_preprocessing.ipynb
│   │   ├── 03_content_based.ipynb
│   │   ├── 04_collaborative.ipynb
│   │   ├── 05_hybrid.ipynb
│   │   └── 06_evaluation.ipynb
│   ├── scripts/
│   │   ├── download_dataset.py
│   │   ├── preprocess.py
│   │   ├── train_content_based.py
│   │   ├── train_collaborative.py
│   │   ├── train_hybrid.py
│   │   └── evaluate.py
│   ├── data/
│   │   ├── raw/                # Retailrocket CSV files
│   │   ├── processed/          # Cleaned parquet files
│   │   └── mapping/            # retailrocket_id ↔ supabase_product_id
│   └── requirements.txt
│
├── supabase/                   # Database schema, migrations, RLS, seed data
│   ├── migrations/
│   │   ├── 001_initial_schema.sql
│   │   ├── 002_rls_policies.sql
│   │   ├── 003_recommendations_table.sql
│   │   └── 004_seed_data.sql
│   ├── seed/
│   │   ├── categories.json
│   │   └── products.json
│   └── types.ts                # Generated TypeScript types from Supabase
│
├── docs/
│   ├── specs/
│   │   └── 2026-11-25-shopsense-ai-design.md  (this spec)
│   ├── plans/
│   │   └── 2026-11-25-shopsense-ai-implementation.md  (this plan)
│   └── api/
│       ├── nextjs-api.md
│       └── fastapi-api.md
│
├── .github/workflows/          # CI/CD
│   ├── web.yml
│   ├── recommender.yml
│   └── data-pipeline.yml
│
├── docker-compose.yml          # Local dev (Supabase not included - use cloud)
├── package.json                # Root workspace (optional, for scripts)
└── README.md
```

---

## Task Breakdown

### Phase 0: Foundation & Tooling (Week 1, parallelizable)

#### Task 1: Repository Setup & CI/CD Skeleton

**Files:**
- Create: `package.json` (root, optional workspace scripts)
- Create: `docker-compose.yml` (local dev services: none for Supabase, but placeholder for FastAPI)
- Create: `.github/workflows/web.yml`
- Create: `.github/workflows/recommender.yml`
- Create: `.github/workflows/data-pipeline.yml`
- Create: `README.md`

**Interfaces:**
- Consumes: none
- Produces: Runnable CI for all three apps; `docker-compose up` starts FastAPI locally

- [ ] **Step 1: Write root `package.json` with workspace scripts**
- [ ] **Step 2: Write `docker-compose.yml` with FastAPI service (port 8000)**
- [ ] **Step 3: Write GitHub Actions for web (lint, typecheck, test, build)**
- [ ] **Step 4: Write GitHub Actions for recommender (lint, test, build Docker)**
- [ ] **Step 5: Write GitHub Actions for data-pipeline (run notebooks/scripts)**
- [ ] **Step 6: Verify all workflows pass on empty repos**
- [ ] **Step 7: Commit**

```bash
git add package.json docker-compose.yml .github/workflows/*.yml README.md
git commit -m "chore: repo skeleton + CI/CD"
```

---

#### Task 2: Supabase Project Provisioning & Type Generation

**Files:**
- Create: `supabase/migrations/001_initial_schema.sql`
- Create: `supabase/migrations/002_rls_policies.sql`
- Create: `supabase/migrations/003_recommendations_table.sql`
- Create: `supabase/migrations/004_seed_data.sql`
- Create: `supabase/seed/categories.json`
- Create: `supabase/seed/products.json`
- Create: `supabase/types.ts` (generated)
- Modify: `apps/web/src/lib/supabase.ts` (client config)

**Interfaces:**
- Consumes: Task 1 (repo exists)
- Produces: Live Supabase project with 9 tables, RLS, seed data; `supabase/types.ts` for Web app

- [ ] **Step 1: Provision Supabase project (cloud), note URL + anon/service keys**
- [ ] **Step 2: Write `001_initial_schema.sql` — all 9 tables per spec §3.2**
- [ ] **Step 3: Write `002_rls_policies.sql` — policies per spec §2.4 (security):**
  - `USERS`: users read own, admins read all
  - `PRODUCTS`: public read, admin write
  - `CATEGORIES`: public read, admin write
  - `CARTS`/`CART_ITEMS`: users CRUD own, admins all
  - `ORDERS`/`ORDER_ITEMS`: users read own, admins all
  - `INTERACTIONS`: users insert own, users read own, admins all
  - `RECOMMENDATIONS`: users read own, admins all
- [ ] **Step 4: Write `003_recommendations_table.sql` — confirm RECOMMENDATIONS table exists with indexes on (user_id, generated_at)**
- [ ] **Step 5: Write `004_seed_data.sql` + JSON seeds — 10+ categories, 50+ products with realistic data**
- [ ] **Step 6: Run migrations via Supabase CLI or dashboard**
- [ ] **Step 7: Generate TypeScript types: `supabase gen types typescript --project-id <id> > supabase/types.ts`**
- [ ] **Step 8: Write `apps/web/src/lib/supabase.ts` — createBrowserClient/createServerClient with env vars**
- [ ] **Step 9: Verify RLS: insert as client, attempt cross-user read → expect 0 rows**
- [ ] **Step 10: Commit**

```bash
git add supabase/ apps/web/src/lib/supabase.ts
git commit -m "feat: Supabase schema, RLS, seeds, types"
```

---

### Phase 1: Data Pipeline & Model Training (Weeks 2–4, IA/Data Science lead)

#### Task 3: Retailrocket Dataset Download & EDA

**Files:**
- Create: `data-pipeline/scripts/download_dataset.py`
- Create: `data-pipeline/notebooks/01_eda.ipynb`
- Create: `data-pipeline/data/raw/` (gitignored, downloaded)

**Interfaces:**
- Consumes: Task 1 (repo)
- Produces: Three raw CSVs (events, item_properties, category_tree) in `data-pipeline/data/raw/`; EDA notebook with stats

- [ ] **Step 1: Write `download_dataset.py` — fetch Retailrocket from Kaggle (or mirror) to `data/raw/`**
- [ ] **Step 2: Run script, verify three CSVs exist with expected columns**
- [ ] **Step 3: Write `01_eda.ipynb` — load CSVs, print shape, dtypes, missing %, value counts for event types, unique users/items, date range**
- [ ] **Step 4: Run notebook, confirm: ~2.8M events, ~37k items, ~1.4M users, events: view/addtocart/transaction**
- [ ] **Step 5: Commit**

```bash
git add data-pipeline/scripts/download_dataset.py data-pipeline/notebooks/01_eda.ipynb
git commit -m "feat: dataset download + EDA"
```

---

#### Task 4: Preprocessing & Interaction Weighting Pipeline

**Review:** per-task — data migration/persisted format (the weighted interaction matrix is a persisted artifact)

**Files:**
- Create: `data-pipeline/scripts/preprocess.py`
- Create: `data-pipeline/notebooks/02_preprocessing.ipynb`
- Create: `data-pipeline/data/processed/` (parquet files)
- Create: `data-pipeline/data/mapping/retailrocket_to_supabase.json`

**Interfaces:**
- Consumes: Task 3 (raw CSVs)
- Produces: Cleaned parquet files (`events_clean.parquet`, `items_clean.parquet`), mapping file, train/test split indices

- [ ] **Step 1: Write `preprocess.py` — functions:**
  - `clean_events(df) -> DataFrame`: dropna, dedup, filter outliers (timestamp range), map event→weight (view=1, addtocart=3, transaction=5)
  - `clean_items(df) -> DataFrame`: pivot item_properties to wide format (one row per item, columns = properties), merge category_tree
  - `train_test_split(df, test_frac=0.2, seed=42) -> (train_idx, test_idx)`: temporal split by timestamp (last 20% = test)
  - `build_mapping(supabase_products, retailrocket_items) -> dict`: manual or heuristic mapping for seed products
- [ ] **Step 2: Write `02_preprocessing.ipynb` — execute pipeline, save parquets, print stats: train/test sizes, weight distribution, sparsity**
- [ ] **Step 3: Run script + notebook, verify output files exist and weights are exactly {1,3,5}**
- [ ] **Step 4: Create mapping for seeded Supabase products (50 items) → save JSON**
- [ ] **Step 5: Commit**

```bash
git add data-pipeline/scripts/preprocess.py data-pipeline/notebooks/02_preprocessing.ipynb data-pipeline/data/mapping/retailrocket_to_supabase.json
git commit -m "feat: preprocessing pipeline + interaction weights + mapping"
```

---

#### Task 5: Content-Based Filtering Model (TF-IDF + Cosine)

**Files:**
- Create: `data-pipeline/scripts/train_content_based.py`
- Create: `data-pipeline/notebooks/03_content_based.ipynb`
- Create: `data-pipeline/models/content_based/` (artifact: `tfidf_vectorizer.pkl`, `item_similarity.npz`, `item_id_to_idx.json`)

**Interfaces:**
- Consumes: Task 4 (cleaned items parquet, mapping)
- Produces: Fitted TF-IDF vectorizer, item×item cosine similarity matrix (sparse), item ID ↔ index maps

- [ ] **Step 1: Write `train_content_based.py` — functions:**
  - `build_corpus(items_df) -> List[str]`: concatenate name + description + category + brand + properties
  - `fit_tfidf(corpus, max_features=10000, ngram_range=(1,2)) -> (vectorizer, tfidf_matrix)`
  - `compute_similarity(tfidf_matrix) -> csr_matrix`: cosine_similarity, keep top-100 per item for sparsity
  - `save_artifacts(vectorizer, sim_matrix, item_ids, out_dir)`
- [ ] **Step 2: Write `03_content_based.ipynb` — load items, build corpus, train, save, demo: show top-5 similar for 3 sample items**
- [ ] **Step 3: Run, verify artifacts saved, similarity matrix shape = (n_items, n_items), nnz ≈ n_items × 100**
- [ ] **Step 4: Commit**

```bash
git add data-pipeline/scripts/train_content_based.py data-pipeline/notebooks/03_content_based.ipynb data-pipeline/models/content_based/
git commit -m "feat: content-based model (TF-IDF + cosine)"
```

---

#### Task 6: Collaborative Filtering Model (Item-Based)

**Files:**
- Create: `data-pipeline/scripts/train_collaborative.py`
- Create: `data-pipeline/notebooks/04_collaborative.ipynb`
- Create: `data-pipeline/models/collaborative/` (artifact: `user_item_matrix.npz`, `item_similarity.npz`, `user_id_to_idx.json`, `item_id_to_idx.json`)

**Interfaces:**
- Consumes: Task 4 (cleaned events parquet with weights, train indices)
- Produces: Weighted user-item matrix (CSR), item×item cosine similarity on co-occurrence, ID maps

- [ ] **Step 1: Write `train_collaborative.py` — functions:**
  - `build_user_item_matrix(events_train, user_ids, item_ids) -> csr_matrix`: rows=users, cols=items, values=sum(weights) per (user,item)
  - `compute_item_similarity(user_item_matrix) -> csr_matrix`: cosine on columns (items), top-100 per item
  - `save_artifacts(matrix, sim_matrix, user_ids, item_ids, out_dir)`
- [ ] **Step 2: Write `04_collaborative.ipynb` — load train events, build matrix, compute similarity, save, demo: top-5 for 3 items**
- [ ] **Step 3: Run, verify matrix sparsity ~0.1%, similarity nnz ≈ n_items × 100, weights exactly {1,3,5} aggregated**
- [ ] **Step 4: Pin test — assert interaction weights in matrix match spec (view=1, addtocart=3, purchase=5)**
- [ ] **Step 5: Commit**

```bash
git add data-pipeline/scripts/train_collaborative.py data-pipeline/notebooks/04_collaborative.ipynb data-pipeline/models/collaborative/
git commit -m "feat: collaborative filtering (item-based, weighted)"
```

---

#### Task 7: Hybrid Fusion Model & Cold Start

**Files:**
- Create: `data-pipeline/scripts/train_hybrid.py`
- Create: `data-pipeline/notebooks/05_hybrid.ipynb`
- Create: `data-pipeline/models/hybrid/` (artifact: `alpha.json`, `popular_items.json`, `category_top_items.json`)

**Interfaces:**
- Consumes: Task 5 (content artifacts), Task 6 (collaborative artifacts), Task 4 (test indices, mapping)
- Produces: Calibrated α, popularity fallback list, category fallback lists, hybrid inference function

- [ ] **Step 1: Write `train_hybrid.py` — functions:**
  - `load_content_artifacts(dir) -> (vectorizer, content_sim, item_ids)`
  - `load_collab_artifacts(dir) -> (user_item_matrix, collab_sim, user_ids, item_ids)`
  - `score_content(user_id, content_sim, user_history, k=20) -> List[(item_id, score)]`: average similarity to user's historical items
  - `score_collab(user_id, user_item_matrix, collab_sim, k=20) -> List[(item_id, score)]`: weighted sum of similar items user interacted with
  - `calibrate_alpha(val_users, content_scores, collab_scores, ground_truth) -> float`: grid search α ∈ [0,1] step 0.05, maximize NDCG@10 on validation
  - `get_popular_items(events_train, k=50) -> List[item_id]`: by weighted interaction count
  - `get_category_top_items(events_train, items_df, k=10) -> Dict[category_id, List[item_id]]`
  - `hybrid_recommend(user_id, α, content_sim, collab_sim, user_item_matrix, user_history, k=20, cold_start=True) -> List[(item_id, score)]`
- [ ] **Step 2: Write `05_hybrid.ipynb` — load all artifacts, calibrate α on validation split, save α + fallbacks, demo hybrid for 5 users (mix of new/existing)**
- [ ] **Step 3: Run, verify α ∈ [0,1], cold-start users get popular/category items, existing users get hybrid scores**
- [ ] **Step 4: Pin test — new user (no history) → returns popular items, not empty; new product (no collab) → content-only scores**
- [ ] **Step 5: Commit**

```bash
git add data-pipeline/scripts/train_hybrid.py data-pipeline/notebooks/05_hybrid.ipynb data-pipeline/models/hybrid/
git commit -m "feat: hybrid fusion + cold start + alpha calibration"
```

---

#### Task 8: Evaluation Framework (Precision@K, Recall@K, NDCG@K, Coverage)

**Review:** per-task — data migration/persisted format (evaluation results are persisted artifacts; α leakage risk)

**Files:**
- Create: `data-pipeline/scripts/evaluate.py`
- Create: `data-pipeline/notebooks/06_evaluation.ipynb`
- Create: `data-pipeline/models/evaluation/` (artifact: `metrics.json`, `per_user_metrics.parquet`)

**Interfaces:**
- Consumes: Task 7 (hybrid function, α, test indices), Task 4 (test events as ground truth)
- Produces: Metrics for four models (Popularity baseline, Content, Collaborative, Hybrid) at K=5,10,20; per-user metrics

- [ ] **Step 1: Write `evaluate.py` — functions:**
  - `get_ground_truth(test_events, user_ids) -> Dict[user_id, Set[item_id]]`: items with transaction/purchase in test
  - `precision_at_k(recs, gt, k) -> float`
  - `recall_at_k(recs, gt, k) -> float`
  - `ndcg_at_k(recs, gt, k) -> float`
  - `coverage(all_recs, catalog_size) -> float`
  - `evaluate_model(recommend_fn, test_users, ground_truth, catalog_size, ks=[5,10,20]) -> Dict`
  - `run_evaluation() -> Dict`: loads α from hybrid artifacts, runs all four models, saves `metrics.json`
- [ ] **Step 2: Write `06_evaluation.ipynb` — run evaluation, print comparison table, save per-user metrics**
- [ ] **Step 3: Run, verify Hybrid ≥ Collaborative ≥ Content ≥ Popularity on NDCG@10 (expected per spec)**
- [ ] **Step 4: Pin test — α used in evaluation must equal α saved in Task 7 (no re-calibration on test set)**
- [ ] **Step 5: Commit**

```bash
git add data-pipeline/scripts/evaluate.py data-pipeline/notebooks/06_evaluation.ipynb data-pipeline/models/evaluation/
git commit -m "feat: evaluation framework + benchmark results"
```

---

### Phase 2: FastAPI Recommender Microservice (Week 5, IA/Data Science + Web Dev integration)

#### Task 9: FastAPI Service Skeleton + Model Loading

**Files:**
- Create: `apps/recommender/app/main.py`
- Create: `apps/recommender/app/core/config.py`
- Create: `apps/recommender/app/core/lifespan.py`
- Create: `apps/recommender/app/models/schemas.py`
- Create: `apps/recommender/app/services/model_loader.py`
- Create: `apps/recommender/requirements.txt`
- Create: `apps/recommender/Dockerfile`
- Modify: Copy model artifacts from `data-pipeline/models/` → `apps/recommender/models/`

**Interfaces:**
- Consumes: Task 7 (hybrid artifacts), Task 8 (α)
- Produces: Running FastAPI on :8000 with `/health`, model loaded at startup

- [ ] **Step 1: Write `requirements.txt` — fastapi, uvicorn, pydantic, pydantic-settings, numpy, scikit-learn, pandas, joblib**
- [ ] **Step 2: Write `Dockerfile` — python:3.11-slim, copy requirements, install, copy app, expose 8000, run uvicorn**
- [ ] **Step 3: Write `config.py` — Settings class with `MODEL_DIR`, `ALPHA`, `TOP_K_DEFAULT` from env**
- [ ] **Step 4: Write `schemas.py` — Pydantic models:**
  - `RecommendRequest(user_id: str, k: int = 20, context: Literal["home", "product"] = "home")`
  - `SimilarRequest(product_id: str, k: int = 10)`
  - `RecommendResponse(recommendations: List[RecommendationItem])`
  - `RecommendationItem(product_id: str, score: float, model: Literal["content", "collaborative", "hybrid"])`
- [ ] **Step 5: Write `model_loader.py` — `load_models()` called at startup: loads TF-IDF, content_sim, collab_sim, user_item_matrix, α, popular_items, category_top_items, ID maps; stores in `app.state`**
- [ ] **Step 6: Write `lifespan.py` — asynccontextmanager for startup/shutdown, calls `load_models()`**
- [ ] **Step 7: Write `main.py` — FastAPI app, include lifespan, `/health` endpoint, include routers (next task)**
- [ ] **Step 8: Copy model artifacts: `cp -r data-pipeline/models/* apps/recommender/models/`**
- [ ] **Step 9: Run locally: `docker-compose up recommender`, verify `/health` returns 200 + model loaded status**
- [ ] **Step 10: Commit**

```bash
git add apps/recommender/
git commit -m "feat: FastAPI skeleton + model loading"
```

---

#### Task 10: FastAPI Recommendation Endpoints

**Files:**
- Create: `apps/recommender/app/routes/recommend.py`
- Create: `apps/recommender/app/routes/similar.py`
- Modify: `apps/recommender/app/main.py` (include routers)

**Interfaces:**
- Consumes: Task 9 (loaded models in `app.state`)
- Produces: `POST /recommend`, `POST /similar`, `GET /health` endpoints

- [ ] **Step 1: Write `recommend.py` — `POST /recommend`:**
  - Extract `user_id`, `k`, `context` from request
  - If `user_id` not in user_item_matrix → cold start: return popular items (context=home) or category-top (context=product + product_id)
  - Else: compute hybrid scores using loaded artifacts, return top-k as `RecommendationItem[]`
  - Include `model: "hybrid"` (or "content"/"collaborative" for cold-start)
- [ ] **Step 2: Write `similar.py` — `POST /similar`:**
  - Content-based only: lookup product_id in content_sim, return top-k similar items with scores
  - Used for "similar products" on product detail page
- [ ] **Step 3: Register routers in `main.py`**
- [ ] **Step 4: Test with curl:**
  - Existing user → hybrid recs
  - New user → popular items
  - Product ID → similar items
- [ ] **Step 5: Commit**

```bash
git add apps/recommender/app/routes/ apps/recommender/app/main.py
git commit -m "feat: FastAPI /recommend and /similar endpoints"
```

---

### Phase 3: Next.js Web Application (Weeks 5–7, Web Dev lead)

#### Task 11: Next.js Project Init + Supabase Client + Auth

**Files:**
- Create: `apps/web/package.json`
- Create: `apps/web/tsconfig.json`
- Create: `apps/web/next.config.js`
- Create: `apps/web/tailwind.config.ts`
- Create: `apps/web/src/lib/supabase.ts` (browser + server clients)
- Create: `apps/web/src/lib/api.ts` (FastAPI client)
- Create: `apps/web/src/types/database.ts` (from `supabase/types.ts`)
- Create: `apps/web/src/app/layout.tsx`, `globals.css`
- Create: `apps/web/src/app/(auth)/login/page.tsx`, `register/page.tsx`
- Create: `apps/web/src/app/(auth)/layout.tsx`
- Create: `apps/web/src/middleware.ts` (route protection)

**Interfaces:**
- Consumes: Task 2 (Supabase types, project URL/keys), Task 10 (FastAPI base URL)
- Produces: Running Next.js on :3000 with auth flow, protected routes

- [ ] **Step 1: Initialize Next.js 14 App Router with TypeScript, Tailwind, ESLint**
- [ ] **Step 2: Write `supabase.ts` — `createBrowserClient`, `createServerClient` with `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`**
- [ ] **Step 3: Write `api.ts` — `recommend(userId, k, context)`, `similar(productId, k)` calling FastAPI with `FASTAPI_URL`**
- [ ] **Step 4: Copy `supabase/types.ts` → `src/types/database.ts`**
- [ ] **Step 5: Write `(auth)` layout + login/register pages with Supabase Auth (email/password)**
- [ ] **Step 6: Write `middleware.ts` — protect `(client)` and `(admin)` routes, redirect unauthenticated to login, check `role` claim for admin**
- [ ] **Step 7: Run `npm run dev`, verify login/register works, session persists, admin route blocked for clients**
- [ ] **Step 8: Commit**

```bash
git add apps/web/
git commit -m "feat: Next.js init + Supabase auth + route protection"
```

---

#### Task 12: Client-Facing Pages (Catalog, Product, Cart, Checkout, Account)

**Files:**
- Create: `apps/web/src/app/(client)/layout.tsx` (client shell with header/cart badge)
- Create: `apps/web/src/app/(client)/page.tsx` (home with personalized recommendations)
- Create: `apps/web/src/app/(client)/catalog/page.tsx` (search, filters, grid)
- Create: `apps/web/src/app/(client)/product/[id]/page.tsx` (detail + similar products)
- Create: `apps/web/src/app/(client)/cart/page.tsx`
- Create: `apps/web/src/app/(client)/checkout/page.tsx` (simulated payment)
- Create: `apps/web/src/app/(client)/account/page.tsx` (profile + order history)
- Create: `apps/web/src/components/` (ProductCard, ProductGrid, CartDrawer, RecommendationCarousel, Header, Footer)
- Create: `apps/web/src/hooks/useCart.ts`, `useRecommendations.ts`, `useAuth.ts`

**Interfaces:**
- Consumes: Task 11 (Supabase client, FastAPI client, auth), Task 2 (product/category data)
- Produces: Full customer shopping journey with recommendations on home + product pages

- [ ] **Step 1: Write `(client)/layout.tsx` — header with logo, search, cart link, user menu; cart badge from `useCart`**
- [ ] **Step 2: Write `useCart.ts` — server action + client state sync: `addItem`, `removeItem`, `updateQty`, `getCart` (reads CARTS/CART_ITEMS via Supabase)**
- [ ] **Step 3: Write `useRecommendations.ts` — calls FastAPI `/recommend` (home) or `/similar` (product), caches in SWR/React Query**
- [ ] **Step 4: Write home page — fetch recommendations for logged-in user (or popular for anonymous), render `RecommendationCarousel`**
- [ ] **Step 5: Write catalog page — server component: fetch categories + products with filters (category, price range, search), render `ProductGrid`**
- [ ] **Step 6: Write product detail page — fetch product, fetch similar via `/similar`, render details + `RecommendationCarousel` (similar)**
- [ ] **Step 7: Write cart page — list items, qty controls, total, proceed to checkout**
- [ ] **Step 8: Write checkout page — simulated payment: create ORDER + ORDER_ITEMS, clear CART_ITEMS, record INTERACTIONS (purchase), redirect to account**
- [ ] **Step 9: Write account page — profile edit, order history (ORDERS + ORDER_ITEMS join)**
- [ ] **Step 10: Record INTERACTIONS on: product view (view), add to cart (add_to_cart), purchase (transaction)**
- [ ] **Step 11: Test full flow: browse → recommend → cart → checkout → order history**
- [ ] **Step 12: Commit**

```bash
git add apps/web/src/app/(client)/ apps/web/src/components/ apps/web/src/hooks/
git commit -m "feat: client pages + cart + checkout + recommendations + interactions"
```

---

#### Task 13: Admin Dashboard

**Files:**
- Create: `apps/web/src/app/(admin)/layout.tsx`
- Create: `apps/web/src/app/(admin)/page.tsx` (KPIs overview)
- Create: `apps/web/src/app/(admin)/products/page.tsx` (CRUD)
- Create: `apps/web/src/app/(admin)/orders/page.tsx` (list + status update)
- Create: `apps/web/src/app/(admin)/users/page.tsx` (list + role toggle)
- Create: `apps/web/src/app/(admin)/analytics/page.tsx` (charts: interactions by type, top products, AI metrics)
- Create: `apps/web/src/components/admin/` (KPICard, DataTable, ChartWrapper, ProductForm)
- Create: `apps/web/src/hooks/admin/useAdminData.ts`

**Interfaces:**
- Consumes: Task 11 (admin-protected Supabase client), Task 8 (evaluation metrics for AI performance panel)
- Produces: Admin panel with KPIs, product/order/user management, analytics charts

- [ ] **Step 1: Write `(admin)/layout.tsx` — sidebar navigation, logout, role badge**
- [ ] **Step 2: Write `useAdminData.ts` — server actions for: `getKPIs()`, `getTopProducts(limit)`, `getInteractionBreakdown()`, `getAIPerfMetrics()` (from RECOMMENDATIONS table + evaluation metrics)**
- [ ] **Step 3: Write dashboard page — KPI cards (clients, products, orders, revenue), recent orders table, interaction type pie chart**
- [ ] **Step 4: Write products page — DataTable with inline edit/delete/create, image upload (Supabase Storage)**
- [ ] **Step 5: Write orders page — filter by status, update status dropdown**
- [ ] **Step 6: Write users page — list with role badge, toggle client↔admin (updates USERS.role)**
- [ ] **Step 7: Write analytics page — bar chart: top viewed/purchased products; line chart: interactions over time; AI panel: Precision@10, NDCG@10, Coverage from evaluation artifacts**
- [ ] **Step 8: Test admin flows with admin account; verify RLS blocks client access**
- [ ] **Step 9: Commit**

```bash
git add apps/web/src/app/(admin)/ apps/web/src/components/admin/ apps/web/src/hooks/admin/
git commit -m "feat: admin dashboard + analytics + AI metrics"
```

---

### Phase 4: Integration, Testing & Deployment (Week 8)

#### Task 14: End-to-End Integration Testing

**Files:**
- Create: `apps/web/tests/e2e/` (Playwright tests)
- Create: `apps/recommender/tests/` (pytest for FastAPI)

**Interfaces:**
- Consumes: All prior tasks
- Produces: Passing E2E suite covering critical paths

- [ ] **Step 1: Write FastAPI tests — `/health`, `/recommend` (existing user, new user, cold-start product), `/similar`**
- [ ] **Step 2: Write Playwright tests — auth flow, catalog browse, add-to-cart, checkout, recommendation display, admin login + dashboard**
- [ ] **Step 3: Run test suites, fix flaky tests**
- [ ] **Step 4: Commit**

```bash
git add apps/web/tests/ apps/recommender/tests/
git commit -m "test: e2e + unit tests for integration"
```

---

#### Task 15: Production Deployment Configuration

**Files:**
- Create: `apps/web/vercel.json` (or use Vercel dashboard config)
- Create: `apps/recommender/railway.json` / `render.yaml` / `fly.toml` (pick one Python host)
- Modify: `.github/workflows/web.yml` (add deploy step)
- Modify: `.github/workflows/recommender.yml` (add deploy step)
- Create: `.env.example` files for each app

**Interfaces:**
- Consumes: All prior tasks
- Produces: Deployed URLs for frontend, API, recommender

- [ ] **Step 1: Configure Vercel project for `apps/web` — env vars: Supabase URL/keys, FastAPI URL**
- [ ] **Step 2: Configure Python host (Railway/Render/Fly) for `apps/recommender` — env vars: MODEL_DIR, ALPHA, CORS origins**
- [ ] **Step 3: Update GitHub Actions to deploy on merge to main**
- [ ] **Step 4: Push to main, verify deployments, test live URLs**
- [ ] **Step 5: Commit**

```bash
git add apps/web/vercel.json apps/recommender/*.yaml .github/workflows/*.yml .env.example
git commit -m "chore: production deployment config"
```

---

#### Task 16: Documentation & Handoff

**Files:**
- Create: `docs/api/nextjs-api.md` (all Next.js API Routes)
- Create: `docs/api/fastapi-api.md` (FastAPI endpoints + schemas)
- Create: `docs/architecture.md` (system diagram, data flows)
- Modify: `README.md` (setup, run, deploy instructions)

**Interfaces:**
- Consumes: All prior tasks
- Produces: Complete documentation for maintainers

- [ ] **Step 1: Document Next.js API Routes: auth, products, cart, orders, interactions, recommendations proxy**
- [ ] **Step 2: Document FastAPI endpoints with request/response examples**
- [ ] **Step 3: Write architecture doc with Mermaid diagram of three-service flow**
- [ ] **Step 4: Update README with local dev (`docker-compose up`, `npm run dev`), env vars, deploy steps**
- [ ] **Step 5: Commit**

```bash
git add docs/ README.md
git commit -m "docs: API docs + architecture + README"
```

---

## Execution Order & Parallelism

| Phase | Tasks | Can Run Parallel | Depends On |
|-------|-------|------------------|------------|
| 0 | 1, 2 | Yes (independent) | — |
| 1 | 3, 4, 5, 6, 7, 8 | 3→4→(5,6)→7→8 | Phase 0 |
| 2 | 9, 10 | 9→10 | Phase 1 (artifacts) |
| 3 | 11, 12, 13 | 11→(12,13) | Phase 0 (Supabase), Phase 2 (FastAPI URL) |
| 4 | 14, 15, 16 | 14→15, 16 | All prior |

**Critical Path:** 3→4→5/6→7→8→9→10→11→12/13→14→15 (≈7 weeks with 2 people)

---

## Review Marks Summary

| Task | Review Class | Reason |
|------|--------------|--------|
| 2 | per-task — security/auth | RLS policies are the primary security boundary |
| 4 | per-task — data migration | Interaction weights persisted; drift breaks model |
| 7 | per-task — concurrency/logic | Cold-start fallback logic must be correct for all user states |
| 8 | per-task — data migration | α calibration leakage invalidates evaluation |
| 11 | per-task — security/auth | Auth middleware + role checks protect admin routes |

---

## Approval Request

**Design:** `docs/specs/2026-11-25-shopsense-ai-design.md` (the spec you provided)
**Plan:** `docs/plans/2026-11-25-shopsense-ai-implementation.md` (this document, 16 tasks)
**Method:** Subagent-driven (superpowers:subagent-driven-development) — 16 tasks with clear interfaces, 5 tasks needing per-task review, independent parallelism in Phases 0, 1, 3.
**Workspace:** New branch `shopsense-ai-implementation` in this checkout.

**Calls I made for you:**
- Split into 3 apps (web, recommender, data-pipeline) rather than monorepo packages — matches spec's three-service architecture
- Used App Router (Next.js 14) not Pages Router — modern default
- Chose item-based collaborative filtering (spec says "Item-Based Collaborative Filtering") over user-based
- Chose temporal train/test split (not random) — prevents data leakage in sequential interactions
- Fixed α calibration on validation set only — prevents test-set leakage
- Simulated payment only — per spec V1 scope
- Supabase cloud (not local) — spec says "Supabase (PostgreSQL + Auth)" as managed service

Approve both, or tell me what to change (the method included); reply `/wt <branch>` if you want it in its own worktree.