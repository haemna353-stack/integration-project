# Next.js API Routes Documentation

This document describes all API routes in the ShopSense AI Next.js application.

## Authentication Routes

### `GET /api/auth/callback`
Handles OAuth callback from Supabase Auth providers (Google, GitHub).

**Query Parameters:**
- `code` (string) - Authorization code from provider
- `next` (string, optional) - Redirect URL after auth

**Response:** Redirects to dashboard or specified `next` URL.

---

## Recommender Proxy Routes

### `GET /api/recommender/health`
Proxies health check to FastAPI recommender service.

**Response:**
```json
{
  "status": "healthy",
  "version": "1.0.0",
  "models_loaded": true
}
```

### `POST /api/recommender/recommend`
Proxies recommendation request to FastAPI.

**Request Body:**
```json
{
  "user_id": "string",
  "product_id": "string (optional)",
  "k": "number (1-50, default: 10)"
}
```

**Response:**
```json
{
  "user_id": "string",
  "recommendations": [
    {
      "product_id": "string",
      "score": "number (0-1)",
      "algorithm": "hybrid|content|collaborative|popular|cold_start_popular|cold_start_category"
    }
  ],
  "model": "hybrid|cold_start_popular|cold_start_category"
}
```

### `POST /api/recommender/similar`
Proxies similar products request to FastAPI.

**Request Body:**
```json
{
  "product_id": "string",
  "k": "number (1-50, default: 10)"
}
```

**Response:**
```json
{
  "product_id": "string",
  "similar_products": [
    {
      "product_id": "string",
      "score": "number (0-1)",
      "algorithm": "content"
    }
  ]
}
```

---

## Client-Side Supabase Operations

These operations are performed via Supabase client in React hooks, not through Next.js API routes.

### Products

#### Get Products (Catalog)
```typescript
const { data } = await supabase
  .from('PRODUCTS')
  .select('*')
  .eq('is_active', true)
  .order('created_at', { ascending: false })
  .range(offset, offset + limit - 1);
```

#### Get Product by ID
```typescript
const { data } = await supabase
  .from('PRODUCTS')
  .select('*')
  .eq('id', productId)
  .single();
```

#### Search Products
```typescript
const { data } = await supabase
  .from('PRODUCTS')
  .select('*')
  .ilike('name', `%${query}%`)
  .eq('is_active', true);
```

### Cart

#### Get User Cart
```typescript
const { data } = await supabase
  .from('CARTS')
  .select('id, CART_ITEMS(product_id, quantity, PRODUCTS(*))')
  .eq('user_id', userId)
  .single();
```

#### Add to Cart
```typescript
const { data } = await supabase
  .from('CART_ITEMS')
  .upsert({
    cart_id: cartId,
    product_id: productId,
    quantity: qty
  });
```

#### Update Cart Item Quantity
```typescript
const { data } = await supabase
  .from('CART_ITEMS')
  .update({ quantity: newQty })
  .eq('id', itemId);
```

#### Remove from Cart
```typescript
const { error } = await supabase
  .from('CART_ITEMS')
  .delete()
  .eq('id', itemId);
```

### Orders

#### Create Order
```typescript
const { data: order } = await supabase
  .from('ORDERS')
  .insert({
    user_id: userId,
    total_amount: total,
    status: 'completed',
    shipping_address: address
  })
  .select()
  .single();

const { error } = await supabase
  .from('ORDER_ITEMS')
  .insert(items.map(item => ({
    order_id: order.id,
    product_id: item.product_id,
    quantity: item.quantity,
    price: item.price
  })));
```

#### Get User Orders
```typescript
const { data } = await supabase
  .from('ORDERS')
  .select('*, ORDER_ITEMS(*, PRODUCTS(*))')
  .eq('user_id', userId)
  .order('created_at', { ascending: false });
```

### Interactions

#### Record Interaction
```typescript
const { error } = await supabase
  .from('INTERACTIONS')
  .insert({
    user_id: userId,
    product_id: productId,
    interaction_type: 'view' | 'add_to_cart' | 'purchase',
    metadata: {}
  });
```

### Recommendations (Client Hooks)

#### `useRecommendations(userId, productId?)`
Fetches personalized recommendations via `/api/recommender/recommend`.

```typescript
const { recommendations, loading, error } = useRecommendations(userId, productId);
```

#### `useSimilarProducts(productId)`
Fetches similar products via `/api/recommender/similar`.

```typescript
const { similarProducts, loading, error } = useSimilarProducts(productId);
```

---

## Admin Routes (Client-Side via useAdminData Hook)

All admin operations use Supabase client directly with service role key for elevated privileges.

### Dashboard KPIs
```typescript
const { data } = await supabase
  .rpc('get_admin_kpis');
```

### Products CRUD
- List: `supabase.from('PRODUCTS').select('*')`
- Create: `supabase.from('PRODUCTS').insert(product)`
- Update: `supabase.from('PRODUCTS').update(product).eq('id', id)`
- Delete: `supabase.from('PRODUCTS').delete().eq('id', id)`

### Orders Management
```typescript
const { data } = await supabase
  .from('ORDERS')
  .select('*, ORDER_ITEMS(*, PRODUCTS(*)), USERS(*)')
  .order('created_at', { ascending: false });
```

### Users Management
```typescript
const { data } = await supabase
  .from('USERS')
  .select('*')
  .order('created_at', { ascending: false });
```

### Analytics
```typescript
const { data: topProducts } = await supabase.rpc('get_top_products');
const { data: interactionsOverTime } = await supabase.rpc('get_interactions_over_time');
const { data: aiMetrics } = await supabase.rpc('get_ai_performance_metrics');
```

---

## Error Handling

All API routes return standardized error responses:

```json
{
  "error": "Error message",
  "code": "ERROR_CODE",
  "statusCode": 400
}
```

Common status codes:
- `400` - Bad Request (validation error)
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error
- `503` - Service Unavailable (recommender down)

---

## Rate Limiting

Recommender proxy routes are rate-limited:
- `/recommend`: 60 requests/minute per IP
- `/similar`: 60 requests/minute per IP
- `/health`: 120 requests/minute per IP
