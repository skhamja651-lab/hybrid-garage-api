-- ================================================================
--  Hybrid Garage — Database Schema
--  Run this once on your Neon PostgreSQL database
--  to create all the tables the app needs.
-- ================================================================

-- We use a simple "document store" pattern:
-- Each table has an id (auto), a data (JSONB), and timestamps.
-- JSONB lets us store flexible data without changing the schema.

CREATE TABLE IF NOT EXISTS customers (
  id SERIAL PRIMARY KEY,
  data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invoices (
  id SERIAL PRIMARY KEY,
  data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS job_cards (
  id SERIAL PRIMARY KEY,
  data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS estimates (
  id SERIAL PRIMARY KEY,
  data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inventory (
  id SERIAL PRIMARY KEY,
  data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS car_entries (
  id SERIAL PRIMARY KEY,
  data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS expenses (
  id SERIAL PRIMARY KEY,
  data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index on data for faster searches
CREATE INDEX IF NOT EXISTS idx_customers_data ON customers USING gin(data);
CREATE INDEX IF NOT EXISTS idx_invoices_data ON invoices USING gin(data);
CREATE INDEX IF NOT EXISTS idx_job_cards_data ON job_cards USING gin(data);
CREATE INDEX IF NOT EXISTS idx_car_entries_data ON car_entries USING gin(data);

-- Done!
SELECT 'Database setup complete!' as status;
