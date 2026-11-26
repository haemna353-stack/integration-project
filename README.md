# ShopSense AI

An e-commerce platform with a hybrid recommendation system (Content-Based + Collaborative Filtering) built with:

- **Frontend**: Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS
- **Recommendation Engine**: FastAPI, Python 3.11+, scikit-learn, TF-IDF, Cosine Similarity
- **Backend**: Supabase (PostgreSQL + Auth + Row Level Security)
- **Deployment**: Vercel (Web), Supabase Cloud (DB), Render (FastAPI), GitHub Actions (CI/CD)

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           SHOPSENSE AI ARCHITECTURE                          │
└─────────────────────────────────────────────────────────────────────────────┘

┌──────────────────┐     ┌──────────────────┐     ┌──────────────────────────┐
│   NEXT.JS WEB    │     │    SUPABASE      │     │   FASTAPI RECOMMENDER    │
│   (Frontend)     │◄───►│  (PostgreSQL +   │     │   (ML Microservice)      │
│                  │     │   Auth + Realtime)│     │                          │
│ • App Router     │     │                  │     │ • Content-Based (TF-IDF) │
│ • Server Comp.   │     │ • Users, Products│     │ • Collaborative (Item-CF)│
│ • API Routes     │     │ • Carts, Orders  │     │ • Hybrid Fusion (α=0.0)  │
│ • Supabase Client│     │ • Interactions   │     │ • Model Serving          │
│ • Auth Middleware│     │ • RLS Policies   │     │ • REST API               │
└────────┬─────────┘     └────────┬─────────┘     └────────────┬─────────────┘
         │                        │                            │
         │   Supabase Client      │                            │   HTTP/JSON
         │   (Direct DB Access)   │                            │   (Proxy via
         │                        │                            │    Next.js API)
         └────────────────────────┴────────────────────────────┘
```

### Services

| Service | Port | Description |
|---------|------|-------------|
| Web (Next.js) | 3000 | Frontend + API Routes (proxy to Supabase/FastAPI) |
| Recommender (FastAPI) | 8000 | ML inference API (`/recommend`, `/similar`, `/health`) |
| Supabase | Cloud | PostgreSQL, Auth, Storage, Realtime |

---

## Quick Start

### Prerequisites

- Node.js 20+
- Python 3.11+
- Docker & Docker Compose
- Supabase account (for cloud database)

### 1. Clone & Install

```bash
git clone <repository-url>
cd shopsense-ai

# Install root dependencies (workspace scripts)
npm install

# Install web app dependencies
cd apps/web && npm install && cd ../..
```

### 2. Environment Variables

Create `.env.local` in `apps/web/`:

```env
# Supabase (get from Supabase Dashboard → Settings → API)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_KEY=your_service_role_key

# FastAPI Recommender
RECOMMENDER_URL=http://localhost:8000
```

Create `.env` in `apps/recommender/` (or use docker-compose env_file):

```env
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_KEY=your_service_role_key
MODEL_PATH=/app/models
LOG_LEVEL=info
```

### 3. Start Development

**Option A: Docker (Recommended for FastAPI)**

```bash
# Start FastAPI recommender service
docker-compose up -d

# In another terminal, start Next.js dev server
npm run dev:web
```

**Option B: Local Python**

```bash
# Terminal 1: FastAPI
cd apps/recommender
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# Terminal 2: Next.js
npm run dev:web
```

### 4. Verify

- **Web**: http://localhost:3000
- **FastAPI Health**: http://localhost:8000/health
- **FastAPI Docs**: http://localhost:8000/docs

---

## Project Structure

```
shopsense-ai/
├── apps/
│   ├── web/                    # Next.js frontend + API Routes
│   │   ├── src/
│   │   │   ├── app/            # App Router pages & API routes
│   │   │   ├── components/     # Shared UI components
│   │   │   ├── lib/            # Supabase client, API clients, utils
│   │   │   ├── hooks/          # React hooks
│   │   │   └── types/          # TypeScript types
│   │   ├── tests/e2e/          # Playwright E2E tests
│   │   ├── playwright.config.ts
│   │   ├── vercel.json         # Vercel deployment config
│   │   ├── .env.example        # Environment template
│   │   └── package.json
│   │
│   └── recommender/            # FastAPI microservice
│       ├── app/
│       │   ├── main.py         # FastAPI entrypoint
│       │   ├── routes/         # API endpoints
│       │   ├── services/       # Model loading, inference
│       │   ├── models/         # Pydantic schemas
│       │   └── core/           # Config, logging
│       ├── models/             # Trained model artifacts
│       ├── tests/              # Pytest unit/integration tests
│       ├── pyproject.toml      # Python project config
│       ├── requirements.txt
│       ├── Dockerfile
│       ├── render.yaml         # Render deployment config
│       └── .env.example        # Environment template
│
├── data-pipeline/              # Retailrocket ETL + model training
│   ├── notebooks/              # Jupyter notebooks (EDA → evaluation)
│   ├── scripts/                # Python scripts (download, train, eval)
│   ├── data/                   # Raw, processed, mapping data
│   └── requirements.txt
│
├── supabase/                   # Database schema, migrations, seeds
│   ├── migrations/             # SQL migrations (001-004)
│   ├── seed/                   # JSON seed data
│   └── types.ts                # Generated TypeScript types
│
├── docs/
│   ├── api/
│   │   ├── nextjs-api.md       # Next.js API routes documentation
│   │   └── fastapi-api.md      # FastAPI endpoints documentation
│   ├── architecture.md         # System architecture with diagrams
│   ├── specs/                  # Design specifications
│   └── plans/                  # Implementation plans
│
├── .github/workflows/          # CI/CD pipelines
│   ├── web.yml                 # Web CI + Vercel deploy
│   ├── recommender.yml         # Recommender CI + Render deploy
│   └── data-pipeline.yml       # Data pipeline CI
│
├── docker-compose.yml          # Local development (FastAPI only)
├── package.json                # Root workspace scripts
└── README.md
```

---

## CI/CD Pipelines

### Web (`web.yml`)
- **Lint**: ESLint
- **TypeCheck**: TypeScript `tsc --noEmit`
- **Test**: Playwright E2E tests (chromium, firefox, webkit)
- **Build**: `next build`
- **Deploy**: Vercel on push to `main`

### Recommender (`recommender.yml`)
- **Lint**: Ruff (lint + format)
- **Test**: pytest with coverage
- **Build Docker**: Multi-stage Docker build, smoke test
- **Deploy**: Render on push to `main`

### Data Pipeline (`data-pipeline.yml`)
- **Lint**: Ruff
- **Notebooks**: Execute all notebooks (smoke test)
- **Scripts**: Syntax check + import test

---

## Development Commands

```bash
# Root workspace commands (from repo root)
npm run dev:web          # Start Next.js dev server
npm run dev:recommender  # Start FastAPI via docker-compose
npm run build:web        # Build Next.js for production
npm run build:recommender # Build FastAPI Docker image
npm run lint:web         # Lint web app
npm run lint:recommender # Lint recommender (Ruff)
npm run typecheck:web    # TypeScript type checking
npm run test:web         # Run Playwright E2E tests
npm run test:recommender # Run pytest tests
npm run docker:up        # Start all Docker services
npm run docker:down      # Stop all Docker services
npm run docker:logs      # Follow Docker logs
npm run clean            # Clean all node_modules and build outputs
```

---

## Database Schema (9 Tables)

| Table | Description |
|-------|-------------|
| `USERS` | User profiles (extends Supabase Auth) |
| `CATEGORIES` | Product categories (hierarchical) |
| `PRODUCTS` | Product catalog |
| `CARTS` | User shopping carts |
| `CART_ITEMS` | Items in carts |
| `ORDERS` | Completed orders |
| `ORDER_ITEMS` | Items in orders |
| `INTERACTIONS` | User events (view=1, addtocart=3, purchase=5) |
| `RECOMMENDATIONS` | Generated recommendations with scores |

All tables have **Row Level Security (RLS)** policies enforcing:
- Clients: own data only
- Admins: all data

---

## Recommendation Models

### Content-Based Filtering
- TF-IDF vectorization on product metadata (name, description, category, brand, properties)
- Cosine similarity between item vectors
- Top-100 similar items per product (sparse matrix)

### Collaborative Filtering
- Item-based on weighted user-item interaction matrix
- Weights: View=1, Add-to-Cart=3, Purchase=5
- Cosine similarity on item co-occurrence
- Top-100 similar items per product

### Hybrid
- Linear combination: `α × Content + (1-α) × Collaborative`
- α calibrated on validation set (currently α=0.0 → pure content-based)
- Cold-start: New users → popular items; New products → content-based only

---

## Data Pipeline (Retailrocket Dataset)

1. **Download**: `scripts/download_dataset.py` → `data/raw/`
2. **Preprocess**: `scripts/preprocess.py` → `data/processed/` (parquet)
3. **Content-Based**: `scripts/train_content_based.py` → `models/content_based/`
4. **Collaborative**: `scripts/train_collaborative.py` → `models/collaborative/`
5. **Hybrid**: `scripts/train_hybrid.py` → `models/hybrid/`
6. **Evaluate**: `scripts/evaluate.py` → Precision@K, Recall@K, NDCG@K, Coverage

---

## Testing

### FastAPI Tests (pytest)
```bash
cd apps/recommender
pytest tests/ -v
```

Covers:
- Health endpoints (`/health`, `/model-info`)
- Recommendations for existing users, cold-start users, invalid users
- Similar products for existing/missing products
- Input validation (k bounds, required fields)

### Web Tests (Playwright)
```bash
cd apps/web
npx playwright test
```

Covers:
- **Auth**: Login, register, logout, route protection
- **Catalog**: Browse, search, filter, sort, pagination
- **Product**: Detail page, similar products, add to cart
- **Cart**: Add, update quantity, remove, empty state
- **Checkout**: Full flow (shipping → payment → confirmation)
- **Admin**: Dashboard KPIs, products CRUD, orders, users, analytics

---

## Deployment

### Vercel (Web)
1. Connect GitHub repo to Vercel
2. Set environment variables in Vercel dashboard:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_KEY`
   - `NEXT_PUBLIC_FASTAPI_URL` (Render URL after deploy)
3. Deploy on push to `main`

### Supabase Cloud (Database)
1. Create project at supabase.com
2. Run migrations via Supabase CLI or Dashboard
3. Configure Auth providers (Email, Google, GitHub)
4. Set RLS policies (included in migrations)

### Render (FastAPI)
1. Create new Web Service on Render
2. Connect GitHub repo, select `apps/recommender` as root
3. Use `render.yaml` for configuration (Docker runtime)
4. Add persistent disk for `/app/models` (2.5GB+)
5. Set environment variables:
   - `MODEL_DIR=/app/models`
   - `ALPHA=0.0`
   - `CORS_ORIGINS=https://your-vercel-app.vercel.app`
   - `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`
6. Deploy - Render will build Docker image and run health checks

### GitHub Actions Secrets
Add these in GitHub repo Settings → Secrets and variables → Actions:
- `VERCEL_TOKEN` - Vercel access token
- `RENDER_API_KEY` - Render API key
- `RENDER_SERVICE_ID` - Render service ID

---

## Documentation

- [Next.js API Routes](docs/api/nextjs-api.md) - All API routes and client-side Supabase operations
- [FastAPI Endpoints](docs/api/fastapi-api.md) - Recommender service API with schemas and examples
- [System Architecture](docs/architecture.md) - Detailed architecture diagrams and data flows

---

## License

MIT License - see LICENSE file for details.

---

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'feat: add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## Support

For questions or issues, please open a GitHub Issue.