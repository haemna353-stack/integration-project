# ShopSense AI - System Architecture

## Overview

ShopSense AI is a three-service e-commerce platform with hybrid AI recommendations:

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

## Service Details

### 1. Next.js Web Application (`apps/web`)

**Tech Stack**: Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Supabase JS

**Key Features**:
- **Server Components** for SEO and initial data loading
- **Client Components** for interactivity (cart, recommendations, auth forms)
- **Middleware** for route protection (auth, admin)
- **API Routes** as proxy to FastAPI recommender
- **Supabase Client** for direct database operations

**Route Structure**:
```
/                          → Landing page (static)
/login, /register          → Auth pages (client)
/client/dashboard          → User dashboard (protected)
/client/catalog            → Product catalog (server)
/client/product/[id]       → Product detail + similar (server)
/client/cart               → Shopping cart (server)
/client/checkout           → Checkout flow (server)
/client/account            → User account (server)
/admin/dashboard           → Admin KPIs (server)
/admin/products            → Product CRUD (client)
/admin/orders              → Order management (client)
/admin/users               → User management (client)
/admin/analytics           → Analytics + AI metrics (server)
```

**Authentication Flow**:
```
User → /login → Supabase Auth → Session Cookie → Middleware validates → Protected Routes
                    ↓
            OAuth (Google/GitHub) → /api/auth/callback → Session
```

**Recommendation Integration**:
```
Product Page → useSimilarProducts(productId) → /api/recommender/similar → FastAPI
Checkout → useRecommendations(userId) → /api/recommender/recommend → FastAPI
Dashboard → useRecommendations(userId) → /api/recommender/recommend → FastAPI
```

---

### 2. Supabase (`PostgreSQL + Auth + Realtime`)

**Database Schema**:
```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   USERS     │     │  PRODUCTS   │     │  CART_ITEMS │
├─────────────┤     ├─────────────┤     ├─────────────┤
│ id (PK)     │     │ id (PK)     │     │ id (PK)     │
│ email       │     │ name        │     │ cart_id (FK)│
│ full_name   │     │ description │     │ product_id  │
│ role        │────►│ price       │     │ quantity    │
│ created_at  │     │ image_url   │     │ created_at  │
└─────────────┘     │ stock       │     └─────────────┘
                    │ category    │            ▲
                    │ is_active   │            │
                    └─────────────┘            │
                           ▲                   │
                           │                   │
                    ┌──────┴──────┐     ┌──────┴──────┐
                    │   CARTS     │     │ INTERACTIONS│
                    ├─────────────┤     ├─────────────┤
                    │ id (PK)     │     │ id (PK)     │
                    │ user_id (FK)│     │ user_id (FK)│
                    │ created_at  │     │ product_id  │
                    └─────────────┘     │ type        │
                                        │ metadata    │
                                        │ created_at  │
                                        └─────────────┘
```

**Additional Tables**:
- `ORDERS` - Order headers (user_id, total, status, shipping)
- `ORDER_ITEMS` - Order line items (order_id, product_id, qty, price)
- `CATEGORIES` - Product categories hierarchy

**Row Level Security (RLS)**:
- Users can only read/write their own data
- Admins (role='admin') bypass RLS via service role key
- Carts, orders, interactions scoped to user_id

**Auth Configuration**:
- Email/password + OAuth (Google, GitHub)
- JWT tokens in httpOnly cookies
- Session persistence across tabs

---

### 3. FastAPI Recommender (`apps/recommender`)

**Tech Stack**: FastAPI, scikit-learn, scipy, numpy, pandas, joblib, uvicorn

**Model Pipeline**:

```
┌─────────────────────────────────────────────────────────────────┐
│                    MODEL TRAINING PIPELINE                       │
└─────────────────────────────────────────────────────────────────┘

Raw Data (RetailRocket)          Preprocessing
    │                               │
    ▼                               ▼
┌─────────┐                   ┌─────────────┐
│ Events  │  ──filter/clean──►│  Interactions│
│ (1.1M)  │                   │  (views,     │
└─────────┘                   │  carts,      │
                              │  purchases)  │
                              └──────┬──────┘
                                     │
                    ┌────────────────┼────────────────┐
                    ▼                ▼                ▼
             ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
             │Content-Based│  │Collaborative│  │  Hybrid     │
             │  (TF-IDF)   │  │  (Item-CF)  │  │  (Fusion)   │
             ├─────────────┤  ├─────────────┤  ├─────────────┤
             │• TF-IDF     │  │• User-Item  │  │• α-weight   │
             │• Cosine Sim │  │  Matrix     │  │• Popular    │
             │• 185K items │  │• Item Sim   │  │  Fallback   │
             └─────────────┘  │  213K items │  └─────────────┘
                              └─────────────┘
                    │                │                │
                    ▼                ▼                ▼
             ┌─────────────────────────────────────────────┐
             │           MODEL ARTIFACTS (joblib)          │
             ├─────────────────────────────────────────────┤
             │ content_sim.pkl       (185K x 185K sparse)  │
             │ content_item_id_to_idx.pkl  (185K mapping)  │
             │ collab_sim.pkl        (213K x 213K sparse)  │
             │ collab_user_id_to_idx.pkl (1.1M mapping)    │
             │ collab_item_id_to_idx.pkl (213K mapping)    │
             │ user_item_matrix.pkl  (1.1M x 213K sparse)  │
             │ alpha.pkl             (float: 0.0)          │
             │ popular_items.pkl     (top 50)              │
             │ category_top_items.pkl (1123 categories)    │
             └─────────────────────────────────────────────┘
```

**Inference Flow**:
```
POST /recommend
    │
    ▼
┌─────────────────────┐
│  Is user in         │
│  collab_user_id_to  │
│  _idx?              │
└─────────┬───────────┘
          │
    ┌─────┴─────┐
    ▼           ▼
   YES         NO
    │           │
    ▼           ▼
┌─────────┐  ┌─────────────────┐
│ Hybrid: │  │ Cold Start:     │
│ α*CF +  │  │ Has product_id? │
│ (1-α)*CB│  └────────┬────────┘
└────┬────┘           │
     │          ┌─────┴─────┐
     │          ▼           ▼
     │        YES          NO
     │         │            │
     │         ▼            ▼
     │   ┌──────────┐ ┌──────────┐
     │   │ Category │ │ Popular  │
     │   │ Top Items│ │ Top Items│
     │   └──────────┘ └──────────┘
     │         │            │
     └────┬────┴────┬────────┘
          │         │
          ▼         ▼
    ┌─────────────────┐
    │ Return Top-K    │
    │ Recommendations │
    └─────────────────┘
```

**API Endpoints**:
- `GET /health` - Service health + model status
- `GET /model-info` - Detailed model metadata
- `POST /recommend` - Hybrid recommendations with cold-start
- `POST /similar` - Content-based product similarity

---

## Data Flows

### 1. User Browse → Recommendation Display
```
User visits /client/product/[id]
    │
    ▼
Next.js Server Component fetches product from Supabase
    │
    ▼
Renders ProductDetail with useSimilarProducts(productId) hook
    │
    ▼
Client calls /api/recommender/similar → FastAPI /similar
    │
    ▼
FastAPI returns similar product IDs (content-based)
    │
    ▼
Next.js enriches with product details from Supabase
    │
    ▼
Displays "Similar Products" carousel
```

### 2. Add to Cart → Interaction Recording
```
User clicks "Add to Cart"
    │
    ▼
useCart.addItem(productId) → Supabase CART_ITEMS upsert
    │
    ▼
useInteractions.record('add_to_cart', productId) → Supabase INTERACTIONS insert
    │
    ▼
Cart UI updates optimistically
```

### 3. Checkout → Order Creation
```
User completes checkout
    │
    ▼
CheckoutClient simulates payment
    │
    ▼
Creates ORDER + ORDER_ITEMS in Supabase
    │
    ▼
Records 'purchase' interactions for each item
    │
    ▼
Clears user's cart
    │
    ▼
Redirects to order confirmation
```

### 4. Admin Analytics
```
Admin visits /admin/analytics
    │
    ▼
Server component calls getTopProducts(), getInteractionsOverTime(), getAIPerfMetrics()
    │
    ▼
Supabase RPCs execute analytical queries
    │
    ▼
Charts rendered with Recharts
```

---

## Deployment Architecture

```
┌────────────────────────────────────────────────────────────────────┐
│                         PRODUCTION DEPLOYMENT                       │
└────────────────────────────────────────────────────────────────────┘

┌─────────────┐     ┌──────────────────┐     ┌─────────────────────┐
│   VERCEL    │     │    SUPABASE      │     │      RENDER         │
│  (Next.js)  │◄───►│  (Managed PG)    │     │   (FastAPI Docker)  │
│             │     │                  │     │                     │
│ • Edge CDN  │     │ • Connection     │     │ • Auto-scaling      │
│ • ISR/SSR   │     │   Pooling        │     │ • Health Checks     │
│ • API Routes│     │ • Auth           │     │ • Persistent Disk   │
│ • Rewrites  │     │ • Realtime       │     │   for Models        │
│   → FastAPI │     │ • Backups        │     │                     │
└─────────────┘     └──────────────────┘     └─────────────────────┘
       │                    │                        │
       │   Supabase Client  │                        │
       │   (Direct)         │                        │   HTTP/JSON
       └────────────────────┴────────────────────────┘
                            │
                   ┌────────┴────────┐
                   │  GitHub Actions │
                   │  CI/CD Pipeline │
                   └─────────────────┘
```

**Environment Variables**:

| Service | Variable | Source |
|---------|----------|--------|
| Vercel | `NEXT_PUBLIC_SUPABASE_URL` | Supabase Dashboard |
| Vercel | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Dashboard |
| Vercel | `SUPABASE_SERVICE_KEY` | Supabase Dashboard |
| Vercel | `NEXT_PUBLIC_FASTAPI_URL` | Render Deployment URL |
| Render | `MODEL_DIR` | `/app/models` (persistent disk) |
| Render | `ALPHA` | `0.0` |
| Render | `CORS_ORIGINS` | Vercel URL |
| Render | `SUPABASE_URL` | Supabase Dashboard |
| Render | `SUPABASE_SERVICE_KEY` | Supabase Dashboard |

---

## Security

- **Authentication**: Supabase Auth (JWT in httpOnly cookies)
- **Authorization**: Middleware route protection + RLS policies
- **API Security**: CORS configured, rate limiting on recommender proxy
- **Data Protection**: HTTPS everywhere, secrets in environment variables
- **Admin Access**: Role-based (`role='admin'` in USERS table)

---

## Monitoring & Observability

- **Vercel**: Built-in analytics, function logs, error tracking
- **Supabase**: Dashboard metrics, query performance, auth logs
- **Render**: Service metrics, health checks, deploy logs
- **FastAPI**: Structured logging, `/health` endpoint for uptime monitoring
- **Client**: Error boundaries, Sentry (optional)

---

## Scaling Considerations

| Component | Current | Scale Strategy |
|-----------|---------|----------------|
| Next.js | Vercel Edge | Automatic |
| Supabase | Managed | Read replicas, connection pooling |
| FastAPI | Render Free | Horizontal (multiple instances), model sharding |
| Models | ~2.5GB RAM | Quantization, ANN indexes, GPU inference |

---

## Future Improvements

1. **Real-time Recommendations**: WebSocket from FastAPI for live updates
2. **A/B Testing**: Multiple alpha values, model versions
3. **Feature Store**: Centralized feature computation
4. **Batch Inference**: Pre-compute recommendations nightly
5. **Vector Database**: Replace cosine similarity with pgvector/FAISS
6. **Event Streaming**: Kafka for interaction events → real-time model updates
