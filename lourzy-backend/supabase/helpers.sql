-- ============================================================
-- LOU'RZY — Additional Supabase SQL Helpers
-- Run in: supabase.com → your project → SQL Editor
-- Run AFTER schema.sql
-- ============================================================

-- Stock decrement function (atomic, prevents race conditions)
CREATE OR REPLACE FUNCTION decrement_stock(p_id UUID, p_qty INTEGER)
RETURNS VOID AS $$
BEGIN
  UPDATE products
  SET stock = stock - p_qty
  WHERE id = p_id AND stock >= p_qty;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Insufficient stock for product %', p_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Stock increment function (for cancellations/refunds)
CREATE OR REPLACE FUNCTION increment_stock(p_id UUID, p_qty INTEGER)
RETURNS VOID AS $$
BEGIN
  UPDATE products SET stock = stock + p_qty WHERE id = p_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Auto-restore stock when order is cancelled
CREATE OR REPLACE FUNCTION restore_stock_on_cancel()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status != 'cancelled' THEN
    -- Restore stock for each item in the order
    UPDATE products p
    SET stock = stock + oi.qty
    FROM order_items oi
    WHERE oi.order_id = NEW.id
      AND oi.product_id = p.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER restore_stock_on_order_cancel
  AFTER UPDATE ON orders
  FOR EACH ROW
  WHEN (NEW.status = 'cancelled' AND OLD.status != 'cancelled')
  EXECUTE FUNCTION restore_stock_on_cancel();

-- ── Admin bootstrap ────────────────────────────────────────────
-- Creates the default admin account.
-- Password is bcrypt hash of 'Admin@2025!' — change this immediately after first login.
-- Generate a new hash: node -e "const b=require('bcryptjs'); b.hash('YourPassword',12).then(console.log)"

INSERT INTO users (
  first_name, last_name, email, phone,
  password_hash, role, verified,
  consent_popia, consent_marketing, consent_date
) VALUES (
  'Admin', 'Lou''rzy', 'admin@lourzy.com', '+27831234567',
  '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj2NJl8tKbei',
  'admin', true,
  true, false, NOW()
) ON CONFLICT (email) DO NOTHING;

-- ── Useful indexes for performance ────────────────────────────
CREATE INDEX IF NOT EXISTS idx_users_verified       ON users(verified);
CREATE INDEX IF NOT EXISTS idx_users_locked         ON users(locked_until) WHERE locked_until IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_products_stock_low   ON products(stock) WHERE stock < 10 AND active = true;
CREATE INDEX IF NOT EXISTS idx_orders_paid          ON orders(paid_at) WHERE paid_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_data_requests_status ON data_requests(status) WHERE status = 'pending';
