-- ============================================================
-- LOU'RZY — Supabase Database Schema
-- Run this in: supabase.com → your project → SQL Editor
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Users ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  first_name        TEXT NOT NULL,
  last_name         TEXT NOT NULL,
  email             TEXT UNIQUE NOT NULL,
  phone             TEXT,
  password_hash     TEXT NOT NULL,
  role              TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  verified          BOOLEAN NOT NULL DEFAULT false,
  otp_code          TEXT,
  otp_expiry        TIMESTAMPTZ,
  otp_attempts      INTEGER DEFAULT 0,
  consent_popia     BOOLEAN NOT NULL DEFAULT false,
  consent_marketing BOOLEAN NOT NULL DEFAULT false,
  consent_date      TIMESTAMPTZ,
  last_login        TIMESTAMPTZ,
  login_attempts    INTEGER DEFAULT 0,
  locked_until      TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ── Products ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS products (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL,
  category    TEXT NOT NULL CHECK (category IN ('Tops', 'Bottoms', 'Co-ords')),
  price       INTEGER NOT NULL CHECK (price > 0),  -- stored in cents (R420 = 42000)
  stock       INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  description TEXT,
  sizes       TEXT[] NOT NULL DEFAULT '{}',
  image_urls  TEXT[] DEFAULT '{}',
  active      BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_active ON products(active);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);

CREATE TRIGGER products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ── Orders ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  id              TEXT PRIMARY KEY,  -- e.g. ORD-A1B2C3D4
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','processing','shipped','delivered','cancelled','refunded')),
  subtotal        INTEGER NOT NULL,   -- cents
  shipping        INTEGER NOT NULL DEFAULT 0,
  total           INTEGER NOT NULL,
  shipping_address JSONB,
  notes           TEXT,
  payfast_token   TEXT,
  paid_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);

CREATE TRIGGER orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ── Order Items ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS order_items (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id   TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  name       TEXT NOT NULL,   -- snapshot at time of order
  size       TEXT NOT NULL,
  qty        INTEGER NOT NULL CHECK (qty > 0),
  price      INTEGER NOT NULL  -- cents, snapshot at time of order
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

-- ── Audit Log (POPIA compliance) ──────────────────────────────
CREATE TABLE IF NOT EXISTS audit_log (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID REFERENCES users(id) ON DELETE SET NULL,
  action     TEXT NOT NULL,  -- e.g. 'user.register', 'user.login', 'data.access_request'
  ip_address TEXT,
  user_agent TEXT,
  metadata   JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_user ON audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_log(action);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_log(created_at DESC);

-- ── Data Requests (POPIA rights) ──────────────────────────────
CREATE TABLE IF NOT EXISTS data_requests (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type         TEXT NOT NULL CHECK (type IN ('access','correction','deletion','restriction','objection')),
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','completed','rejected')),
  notes        TEXT,
  resolved_at  TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Row Level Security (RLS) ──────────────────────────────────
-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_requests ENABLE ROW LEVEL SECURITY;

-- Backend uses service role key (bypasses RLS) — no policies needed for server access
-- These policies are for any direct Supabase client access (e.g. future admin panel):

-- Products: anyone can read active products
CREATE POLICY "products_public_read" ON products
  FOR SELECT USING (active = true);

-- Users: can only read own row
CREATE POLICY "users_self_read" ON users
  FOR SELECT USING (auth.uid()::text = id::text);

-- Orders: can only read own orders  
CREATE POLICY "orders_self_read" ON orders
  FOR SELECT USING (auth.uid()::text = user_id::text);

-- ── Seed Data ──────────────────────────────────────────────────
-- Initial products (price in cents)
INSERT INTO products (name, category, price, stock, description, sizes) VALUES
  ('The Utility Tee', 'Tops', 42000, 24,
   'Heavyweight 280gsm cotton. Dropped shoulders, raw-edge hem. Unisex cut — model is 5''10" wearing size M.',
   ARRAY['XS','S','M','L','XL','XXL']),
  ('Block Set 001', 'Co-ords', 98000, 12,
   'Matching top and bottom set. Bold colour blocking. Made-to-order in Durban. Allow 7–10 business days.',
   ARRAY['XS','S','M','L','XL','XXL']),
  ('Cargo Wide Leg', 'Bottoms', 65000, 18,
   'Relaxed wide-leg cargo pants. Six functional pockets. Unisex fit — size down for a closer fit.',
   ARRAY['XS','S','M','L','XL','XXL']),
  ('Oversized Coach Jacket', 'Tops', 120000, 8,
   'Technical nylon shell. Lou''rzy embroidered branding. Water-resistant finish. Unisex silhouette.',
   ARRAY['S','M','L','XL']),
  ('Boxy Crop Tee', 'Tops', 38000, 30,
   'Cropped boxy silhouette. Ribbed collar. 100% cotton jersey 220gsm. True to size.',
   ARRAY['XS','S','M','L','XL','XXL']),
  ('Jogger Set 002', 'Co-ords', 86000, 15,
   'French terry co-ord. Elastic waist with drawstring. Welt pockets. Lou''rzy woven tab detail.',
   ARRAY['XS','S','M','L','XL'])
ON CONFLICT DO NOTHING;

-- ── Useful views ──────────────────────────────────────────────
CREATE OR REPLACE VIEW order_summary AS
SELECT
  o.id,
  o.status,
  o.total,
  o.created_at,
  u.first_name || ' ' || u.last_name AS customer_name,
  u.email AS customer_email,
  COUNT(oi.id) AS item_count
FROM orders o
JOIN users u ON o.user_id = u.id
LEFT JOIN order_items oi ON o.id = oi.order_id
GROUP BY o.id, u.first_name, u.last_name, u.email;

-- Revenue summary function
CREATE OR REPLACE FUNCTION get_revenue_stats()
RETURNS JSON AS $$
DECLARE result JSON;
BEGIN
  SELECT json_build_object(
    'total_revenue',    COALESCE(SUM(total), 0),
    'total_orders',     COUNT(*),
    'pending_orders',   COUNT(*) FILTER (WHERE status = 'pending'),
    'shipped_orders',   COUNT(*) FILTER (WHERE status = 'shipped')
  ) INTO result
  FROM orders
  WHERE status NOT IN ('cancelled', 'refunded');
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
