-- 001_initial_schema.sql
-- ShopSense AI - Initial database schema per spec §3.2
-- 9 tables: USERS, CATEGORIES, PRODUCTS, CARTS, CART_ITEMS, ORDERS, ORDER_ITEMS, INTERACTIONS, RECOMMENDATIONS

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- ENUM TYPES
-- ============================================
CREATE TYPE user_role AS ENUM ('client', 'admin');
CREATE TYPE order_status AS ENUM ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled');
CREATE TYPE interaction_type AS ENUM ('view', 'add_to_cart', 'purchase');
CREATE TYPE model_type AS ENUM ('content_based', 'collaborative', 'hybrid');

-- ============================================
-- USERS TABLE
-- ============================================
CREATE TABLE USERS (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role user_role NOT NULL DEFAULT 'client',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for email lookups
CREATE INDEX idx_users_email ON USERS(email);

-- ============================================
-- CATEGORIES TABLE
-- ============================================
CREATE TABLE CATEGORIES (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- PRODUCTS TABLE
-- ============================================
CREATE TABLE PRODUCTS (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id UUID NOT NULL REFERENCES CATEGORIES(id) ON DELETE RESTRICT,
    name TEXT NOT NULL,
    description TEXT,
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    image_url TEXT,
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for common queries
CREATE INDEX idx_products_category_id ON PRODUCTS(category_id);
CREATE INDEX idx_products_name_search ON PRODUCTS USING gin(to_tsvector('english', name));

-- ============================================
-- CARTS TABLE
-- ============================================
CREATE TABLE CARTS (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES USERS(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_carts_user_id ON CARTS(user_id);

-- ============================================
-- CART_ITEMS TABLE
-- ============================================
CREATE TABLE CART_ITEMS (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cart_id UUID NOT NULL REFERENCES CARTS(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES PRODUCTS(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(cart_id, product_id)
);

CREATE INDEX idx_cart_items_cart_id ON CART_ITEMS(cart_id);
CREATE INDEX idx_cart_items_product_id ON CART_ITEMS(product_id);

-- ============================================
-- ORDERS TABLE
-- ============================================
CREATE TABLE ORDERS (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES USERS(id) ON DELETE CASCADE,
    total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
    status order_status NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_orders_user_id ON ORDERS(user_id);
CREATE INDEX idx_orders_status ON ORDERS(status);
CREATE INDEX idx_orders_created_at ON ORDERS(created_at);

-- ============================================
-- ORDER_ITEMS TABLE
-- ============================================
CREATE TABLE ORDER_ITEMS (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES ORDERS(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES PRODUCTS(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_order_items_order_id ON ORDER_ITEMS(order_id);
CREATE INDEX idx_order_items_product_id ON ORDER_ITEMS(product_id);

-- ============================================
-- INTERACTIONS TABLE
-- ============================================
CREATE TABLE INTERACTIONS (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES USERS(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES PRODUCTS(id) ON DELETE CASCADE,
    interaction_type interaction_type NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_interactions_user_id ON INTERACTIONS(user_id);
CREATE INDEX idx_interactions_product_id ON INTERACTIONS(product_id);
CREATE INDEX idx_interactions_created_at ON INTERACTIONS(created_at);
CREATE INDEX idx_interactions_user_product ON INTERACTIONS(user_id, product_id);

-- ============================================
-- RECOMMENDATIONS TABLE
-- ============================================
CREATE TABLE RECOMMENDATIONS (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES USERS(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES PRODUCTS(id) ON DELETE CASCADE,
    score NUMERIC(6, 4) NOT NULL CHECK (score >= 0 AND score <= 1),
    model_type model_type NOT NULL,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_recommendations_user_id ON RECOMMENDATIONS(user_id);
CREATE INDEX idx_recommendations_user_generated ON RECOMMENDATIONS(user_id, generated_at DESC);
CREATE INDEX idx_recommendations_product_id ON RECOMMENDATIONS(product_id);

-- ============================================
-- TRIGGER: Auto-create user profile on signup
-- ============================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.USERS (id, full_name, email, role)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
        NEW.email,
        'client'
    );
    RETURN NEW;
EXCEPTION WHEN unique_violation THEN
    -- User profile already exists (e.g., manual creation)
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();