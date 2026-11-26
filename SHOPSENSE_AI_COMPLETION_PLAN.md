# ShopSense AI - Project Completion Plan

## Context
The ShopSense AI e-commerce platform with hybrid recommendation system is ~85% complete. Remaining work: FastAPI endpoint fixes, Next.js client pages completion, E2E testing, deployment config, and documentation.

## Current State (Verified)
- **Tasks 1-8**: DONE - Data pipeline complete with trained models (content-based, collaborative, hybrid, evaluation)
- **Task 9**: DONE - FastAPI skeleton with model loading, `/health` and `/model-info` working
- **Task 10**: IN PROGRESS - FastAPI `/recommend` and `/similar` endpoints created but need verification
- **Task 11**: DONE - Next.js 14 with Supabase Auth, middleware, route protection
- **Task 12**: IN PROGRESS - Client pages (catalog, product, cart, checkout, account) being created
- **Task 13**: DONE - Admin dashboard with KPIs, CRUD, analytics, AI metrics
- **Tasks 14-16**: NOT STARTED

## Approach

### Step 1: Verify & Fix FastAPI Endpoints (Task 10)
- **Target**: `apps/recommender/app/routes/recommend.py`, `apps/recommender/app/routes/similar.py`
- **Action**: Ensure endpoints return proper Pydantic responses, handle cold-start correctly, map retailrocket IDs to Supabase UUIDs using mapping file
- **Verify**: `curl -X POST localhost:8000/recommend -d '{"user_id": "test", "k": 5}'` returns valid JSON

### Step 2: Complete Next.js Client Pages (Task 12)
- **Target**: `apps/web/src/app/(client)/` - layout, page.tsx (home), catalog/page.tsx, product/[id]/page.tsx, cart/page.tsx, checkout/page.tsx, account/page.tsx
- **Components**: `src/components/` - ProductCard, ProductGrid, CartDrawer, RecommendationCarousel, Header, Footer
- **Hooks**: `src/hooks/useCart.ts`, `useRecommendations.ts`, `useAuth.ts`
- **Action**: Ensure all pages render, recommendations display, cart persists, checkout creates orders, interactions recorded
- **Fix Build**: Add `export const dynamic = 'force-dynamic';` as first line to server component pages that use Supabase at build time:
  - `src/app/(client)/page.tsx` (home) - uses `createServerSupabaseClient`
  - `src/app/(client)/catalog/page.tsx` - uses `createServerSupabaseClient`
  - `src/app/(client)/product/[id]/page.tsx` - uses `createServerSupabaseClient`
  - `src/app/(client)/cart/page.tsx` - uses `createServerSupabaseClient`
  - `src/app/(client)/checkout/page.tsx` - uses `createServerSupabaseClient`
  - `src/app/(client)/account/page.tsx` - uses `createServerSupabaseClient`
  - `src/app/admin/dashboard/page.tsx` - uses `getKPIs()` etc from `useAdminData`
  - `src/app/admin/analytics/page.tsx` - uses `getTopProducts()` etc from `useAdminData`
- **Pages NOT needing force-dynamic**: Root `src/app/page.tsx` (no Supabase), `src/app/client/dashboard/page.tsx` (client component), `src/app/admin/orders|products|users/page.tsx` (client components)
- **Verify**: `npm run build` passes, dev server works, full browse→cart→checkout flow functional
### Step 3: E2E Integration Testing (Task 14)
- **Target**: `apps/web/tests/e2e/` (Playwright), `apps/recommender/tests/` (pytest)
- **Action**: Write tests for auth flow, catalog browse, add-to-cart, checkout, recommendation display, admin login
- **Verify**: `npm run test:web` and `npm run test:recommender` pass

### Step 4: Production Deployment Config (Task 15)
- **Target**: `apps/web/vercel.json`, `apps/recommender/railway.json` (or render.yaml/fly.toml), `.github/workflows/*.yml` (deploy steps), `.env.example` files
- **Action**: Configure Vercel for web, Railway/Render/Fly for FastAPI, update GitHub Actions to deploy on merge to main
- **Verify**: Deployments succeed on push to main

### Step 5: Documentation & Handoff (Task 16)
- **Target**: `docs/api/nextjs-api.md`, `docs/api/fastapi-api.md`, `docs/architecture.md`, `README.md` (update)
- **Action**: Document all API endpoints with examples, system diagram, setup/deploy instructions
- **Verify**: All docs render correctly, README has complete setup guide

## Critical Files & Anchors
| File | Symbol/Region | Reason |
|------|---------------|--------|
| `apps/recommender/app/routes/recommend.py` | `POST /recommend` | Core recommendation endpoint, cold-start logic |
| `apps/recommender/app/routes/similar.py` | `POST /similar` | Product similarity endpoint |
| `apps/web/src/hooks/useRecommendations.ts` | `useRecommendations` | Client-side recommendation fetching |
| `apps/web/src/hooks/useCart.ts` | `useCart` | Cart state management |
| `apps/web/src/app/(client)/checkout/page.tsx` | Checkout flow | Order creation + interaction recording |

## Verification
1. **FastAPI**: `docker-compose up recommender` → `curl /health` → `curl /recommend` → `curl /similar` all return 200 with valid schemas
2. **Next.js**: `cd apps/web && npm run build` → `npm run dev` → manual test: login → browse → add to cart → checkout → view orders
3. **E2E**: `npm run test:web` and `npm run test:recommender` pass
4. **Deploy**: Push to main triggers GitHub Actions → Vercel + Railway deployments succeed
5. **Docs**: All `.md` files in `docs/` have content, README has complete setup

## Assumptions & Contingencies
- **FastAPI model artifacts**: Already copied to `apps/recommender/models/` (Task 9 done). If mapping file missing, use direct item IDs.
- **Next.js env vars**: Use `.env.example` template; Supabase credentials needed for full test.
- **Admin user**: Create via Supabase dashboard or seed script for admin dashboard testing.
- **If Task 10 endpoints have bugs**: Fix in place; don't re-architect.
- **If E2E tests flaky**: Focus on critical path (auth → recommend → cart → checkout), skip edge cases.
