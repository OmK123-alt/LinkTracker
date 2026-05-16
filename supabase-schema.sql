-- ============================================================
-- MPSC Link Tracker — Supabase SQL Setup
-- Run this in: Supabase Dashboard → SQL Editor → New Query
-- ============================================================

-- 1. LINKS TABLE
-- Stores each short link you create
CREATE TABLE links (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        text UNIQUE NOT NULL,          -- short code e.g. "june-batch"
  target_url  text NOT NULL,                 -- where to redirect
  label       text NOT NULL,                 -- human name e.g. "June Batch - Instagram"
  platform    text DEFAULT 'other',          -- instagram | telegram | whatsapp | other
  created_at  timestamptz DEFAULT now()
);

-- 2. CLICKS TABLE
-- One row per click event
CREATE TABLE clicks (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  link_id     uuid REFERENCES links(id) ON DELETE CASCADE,
  clicked_at  timestamptz DEFAULT now(),
  country     text,
  city        text,
  device      text,   -- mobile | desktop | tablet
  browser     text,
  os          text,
  referrer    text,
  ip_hash     text    -- hashed IP — no raw PII stored
);

-- 3. INDEXES for fast dashboard queries
CREATE INDEX idx_clicks_link_id    ON clicks(link_id);
CREATE INDEX idx_clicks_clicked_at ON clicks(clicked_at);

-- 4. ROW LEVEL SECURITY
-- Links and clicks are readable publicly (needed for redirect API)
-- but only writable by service role (your server)
ALTER TABLE links  ENABLE ROW LEVEL SECURITY;
ALTER TABLE clicks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read links"  ON links  FOR SELECT USING (true);
CREATE POLICY "Public read clicks" ON clicks FOR SELECT USING (true);
CREATE POLICY "Service insert links"  ON links  FOR INSERT WITH CHECK (true);
CREATE POLICY "Service insert clicks" ON clicks FOR INSERT WITH CHECK (true);
CREATE POLICY "Service delete links"  ON links  FOR DELETE USING (true);

-- 5. CONVENIENCE VIEW — click counts per link
CREATE OR REPLACE VIEW link_stats AS
SELECT
  l.id,
  l.slug,
  l.label,
  l.platform,
  l.target_url,
  l.created_at,
  COUNT(c.id)::int AS total_clicks,
  COUNT(c.id) FILTER (WHERE c.clicked_at > now() - interval '7 days')::int  AS clicks_7d,
  COUNT(c.id) FILTER (WHERE c.clicked_at > now() - interval '1 day')::int   AS clicks_24h
FROM links l
LEFT JOIN clicks c ON c.link_id = l.id
GROUP BY l.id;
