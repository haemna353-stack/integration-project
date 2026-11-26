-- 002_rls_policies.sql
-- ShopSense AI - Row Level Security policies per spec §2.4
-- Security: users read own, admins read all; public read for products/categories

-- Enable RLS on all tables
ALTER TABLE USERS ENABLE ROW LEVEL SECURITY;
ALTER TABLE CATEGORIES ENABLE ROW LEVEL SECURITY;
ALTER TABLE PRODUCTS ENABLE ROW LEVEL SECURITY;
ALTER TABLE CARTS ENABLE ROW LEVEL SECURITY;
ALTER TABLE CART_ITEMS ENABLE ROW LEVEL SECURITY;
ALTER TABLE ORDERS ENABLE ROW LEVEL SECURITY;
ALTER TABLE ORDER_ITEMS ENABLE ROW LEVEL SECURITY;
ALTER TABLE INTERACTIONS ENABLE ROW LEVEL SECURITY;
ALTER TABLE RECOMMENDATIONS ENABLE ROW LEVEL SECURITY;

-- ============================================
-- HELPER FUNCTION: Check if current user is admin
-- ============================================
CREATE OR REPLACE FUNCTION is_admin() RETURNS BOOLEAN AS $$
DECLARE
    v_uid UUID;
BEGIN
    -- Set search_path to avoid ambiguity
    PERFORM set_config('search_path', 'public', false);
    
    -- Handle NULL auth.uid() explicitly
    v_uid := auth.uid();
    IF v_uid IS NULL THEN
        RETURN FALSE;
    END IF;
    
    RETURN EXISTS (
        SELECT 1 FROM public.USERS
        WHERE id = v_uid
        AND role = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ============================================
-- USERS TABLE
-- Users read own, admins read all
-- ============================================
-- Users can read their own profile
CREATE POLICY "users_select_own" ON USERS
    FOR SELECT
    USING (auth.uid() = id);

-- Admins can read all users
CREATE POLICY "users_select_admin" ON USERS
    FOR SELECT
    USING (is_admin());

-- Users can update their own profile
CREATE POLICY "users_update_own" ON USERS
    FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- Admins can update any user
CREATE POLICY "users_update_admin" ON USERS
    FOR UPDATE
    USING (is_admin())
    WITH CHECK (is_admin());

-- Admins can delete users
CREATE POLICY "users_delete_admin" ON USERS
    FOR DELETE
    USING (is_admin());

-- ============================================
-- CATEGORIES TABLE
-- Public read, admin write
-- ============================================
-- Everyone can read categories
CREATE POLICY "categories_select_public" ON CATEGORIES
    FOR SELECT
    USING (true);

-- Admins can insert categories
CREATE POLICY "categories_insert_admin" ON CATEGORIES
    FOR INSERT
    WITH CHECK (is_admin());

-- Admins can update categories
CREATE POLICY "categories_update_admin" ON CATEGORIES
    FOR UPDATE
    USING (is_admin())
    WITH CHECK (is_admin());

-- Admins can delete categories
CREATE POLICY "categories_delete_admin" ON CATEGORIES
    FOR DELETE
    USING (is_admin());

-- ============================================
-- PRODUCTS TABLE
-- Public read, admin write
-- ============================================
-- Everyone can read products
CREATE POLICY "products_select_public" ON PRODUCTS
    FOR SELECT
    USING (true);

-- Admins can insert products
CREATE POLICY "products_insert_admin" ON PRODUCTS
    FOR INSERT
    WITH CHECK (is_admin());

-- Admins can update products
CREATE POLICY "products_update_admin" ON PRODUCTS
    FOR UPDATE
    USING (is_admin())
    WITH CHECK (is_admin());

-- Admins can delete products
CREATE POLICY "products_delete_admin" ON PRODUCTS
    FOR DELETE
    USING (is_admin());

-- ============================================
-- CARTS TABLE
-- Users CRUD own, admins all
-- ============================================
-- Users can read their own cart
CREATE POLICY "carts_select_own" ON CARTS
    FOR SELECT
    USING (auth.uid() = user_id);

-- Admins can read all carts
CREATE POLICY "carts_select_admin" ON CARTS
    FOR SELECT
    USING (is_admin());

-- Users can insert their own cart
CREATE POLICY "carts_insert_own" ON CARTS
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Users can update their own cart
CREATE POLICY "carts_update_own" ON CARTS
    FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Admins can update any cart
CREATE POLICY "carts_update_admin" ON CARTS
    FOR UPDATE
    USING (is_admin())
    WITH CHECK (is_admin());

-- Users can delete their own cart
CREATE POLICY "carts_delete_own" ON CARTS
    FOR DELETE
    USING (auth.uid() = user_id);

-- Admins can delete any cart
CREATE POLICY "carts_delete_admin" ON CARTS
    FOR DELETE
    USING (is_admin());

-- ============================================
-- CART_ITEMS TABLE
-- Users CRUD own (via cart ownership), admins all
-- ============================================
-- Users can read their own cart items
CREATE POLICY "cart_items_select_own" ON CART_ITEMS
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM CARTS
            WHERE CARTS.id = CART_ITEMS.cart_id
            AND CARTS.user_id = auth.uid()
        )
    );

-- Admins can read all cart items
CREATE POLICY "cart_items_select_admin" ON CART_ITEMS
    FOR SELECT
    USING (is_admin());

-- Users can insert into their own cart
CREATE POLICY "cart_items_insert_own" ON CART_ITEMS
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM CARTS
            WHERE CARTS.id = CART_ITEMS.cart_id
            AND CARTS.user_id = auth.uid()
        )
    );

-- Users can update their own cart items
CREATE POLICY "cart_items_update_own" ON CART_ITEMS
    FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM CARTS
            WHERE CARTS.id = CART_ITEMS.cart_id
            AND CARTS.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM CARTS
            WHERE CARTS.id = CART_ITEMS.cart_id
            AND CARTS.user_id = auth.uid()
        )
    );

-- Admins can update any cart item
CREATE POLICY "cart_items_update_admin" ON CART_ITEMS
    FOR UPDATE
    USING (is_admin())
    WITH CHECK (is_admin());

-- Users can delete their own cart items
CREATE POLICY "cart_items_delete_own" ON CART_ITEMS
    FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM CARTS
            WHERE CARTS.id = CART_ITEMS.cart_id
            AND CARTS.user_id = auth.uid()
        )
    );

-- Admins can delete any cart item
CREATE POLICY "cart_items_delete_admin" ON CART_ITEMS
    FOR DELETE
    USING (is_admin());

-- ============================================
-- ORDERS TABLE
-- Users read own, admins all (NO INSERT for clients per spec §2.4)
-- ============================================
-- Users can read their own orders
CREATE POLICY "orders_select_own" ON ORDERS
    FOR SELECT
    USING (auth.uid() = user_id);

-- Admins can read all orders
CREATE POLICY "orders_select_admin" ON ORDERS
    FOR SELECT
    USING (is_admin());

-- Admins can insert any order
CREATE POLICY "orders_insert_admin" ON ORDERS
    FOR INSERT
    WITH CHECK (is_admin());

-- Service role can insert orders (for checkout API)
CREATE POLICY "orders_insert_service" ON ORDERS
    FOR INSERT
    WITH CHECK (auth.role() = 'service_role');

-- Users can update their own orders (e.g., cancel)
CREATE POLICY "orders_update_own" ON ORDERS
    FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Admins can update any order
CREATE POLICY "orders_update_admin" ON ORDERS
    FOR UPDATE
    USING (is_admin())
    WITH CHECK (is_admin());

-- ============================================
-- ORDER_ITEMS TABLE
-- Users read own (via order ownership), admins all (NO INSERT for clients)
-- ============================================
-- Users can read their own order items
CREATE POLICY "order_items_select_own" ON ORDER_ITEMS
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM ORDERS
            WHERE ORDERS.id = ORDER_ITEMS.order_id
            AND ORDERS.user_id = auth.uid()
        )
    );

-- Admins can read all order items
CREATE POLICY "order_items_select_admin" ON ORDER_ITEMS
    FOR SELECT
    USING (is_admin());

-- Admins can insert any order items
CREATE POLICY "order_items_insert_admin" ON ORDER_ITEMS
    FOR INSERT
    WITH CHECK (is_admin());

-- Service role can insert order items (for checkout API)
CREATE POLICY "order_items_insert_service" ON ORDER_ITEMS
    FOR INSERT
    WITH CHECK (auth.role() = 'service_role');

-- ============================================
-- INTERACTIONS TABLE
-- Users insert/read/update/delete own, admins all
-- ============================================
-- Users can read their own interactions
CREATE POLICY "interactions_select_own" ON INTERACTIONS
    FOR SELECT
    USING (auth.uid() = user_id);

-- Admins can read all interactions
CREATE POLICY "interactions_select_admin" ON INTERACTIONS
    FOR SELECT
    USING (is_admin());

-- Users can insert their own interactions
CREATE POLICY "interactions_insert_own" ON INTERACTIONS
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Users can update their own interactions
CREATE POLICY "interactions_update_own" ON INTERACTIONS
    FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Users can delete their own interactions
CREATE POLICY "interactions_delete_own" ON INTERACTIONS
    FOR DELETE
    USING (auth.uid() = user_id);

-- Admins can insert any interactions
CREATE POLICY "interactions_insert_admin" ON INTERACTIONS
    FOR INSERT
    WITH CHECK (is_admin());

-- Admins can update any interactions
CREATE POLICY "interactions_update_admin" ON INTERACTIONS
    FOR UPDATE
    USING (is_admin())
    WITH CHECK (is_admin());

-- Admins can delete any interactions
CREATE POLICY "interactions_delete_admin" ON INTERACTIONS
    FOR DELETE
    USING (is_admin());

-- ============================================
-- RECOMMENDATIONS TABLE
-- Users read own, admins all
-- ============================================
-- Users can read their own recommendations
CREATE POLICY "recommendations_select_own" ON RECOMMENDATIONS
    FOR SELECT
    USING (auth.uid() = user_id);

-- Admins can read all recommendations
CREATE POLICY "recommendations_select_admin" ON RECOMMENDATIONS
    FOR SELECT
    USING (is_admin());

-- Service role can insert recommendations (for background jobs)
CREATE POLICY "recommendations_insert_service" ON RECOMMENDATIONS
    FOR INSERT
    WITH CHECK (auth.role() = 'service_role');

-- Admins can insert recommendations
CREATE POLICY "recommendations_insert_admin" ON RECOMMENDATIONS
    FOR INSERT
    WITH CHECK (is_admin());