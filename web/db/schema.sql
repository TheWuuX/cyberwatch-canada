-- CyberWatch Canada persistent feed schema
CREATE TABLE IF NOT EXISTS threat_records (
  source_key TEXT NOT NULL,
  external_id TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL,
  source_name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Canadian advisory', 'Known exploited vulnerability')),
  verification TEXT NOT NULL DEFAULT 'official-source',
  region TEXT NOT NULL CHECK (region IN ('Canada', 'International')),
  source_published_at TIMESTAMPTZ,
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  raw JSONB NOT NULL DEFAULT '{}'::jsonb,
  location TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  PRIMARY KEY (source_key, external_id)
);

CREATE INDEX IF NOT EXISTS threat_records_published_idx
  ON threat_records (source_published_at DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS threat_records_category_idx
  ON threat_records (category, region);

CREATE TABLE IF NOT EXISTS source_health (
  source_key TEXT PRIMARY KEY,
  source_name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('online', 'unavailable')),
  last_checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_success_at TIMESTAMPTZ,
  records_seen INTEGER NOT NULL DEFAULT 0,
  error_message TEXT
);

CREATE TABLE IF NOT EXISTS ingestion_runs (
  id BIGSERIAL PRIMARY KEY,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ,
  status TEXT NOT NULL CHECK (status IN ('running', 'success', 'partial', 'failed')),
  inserted_count INTEGER NOT NULL DEFAULT 0,
  updated_count INTEGER NOT NULL DEFAULT 0,
  error_count INTEGER NOT NULL DEFAULT 0,
  details JSONB NOT NULL DEFAULT '{}'::jsonb
);


-- Verified incident discovery and corroboration pipeline.
-- Candidate records are private staging data; only rows with status='verified'
-- may be exposed by the public incident API or mapped on the globe.
CREATE TABLE IF NOT EXISTS incident_candidates (
  id BIGSERIAL PRIMARY KEY,
  canonical_key TEXT NOT NULL UNIQUE,
  organization_name TEXT,
  incident_title TEXT NOT NULL,
  incident_summary TEXT NOT NULL DEFAULT '',
  incident_type TEXT NOT NULL DEFAULT 'unspecified',
  incident_date TIMESTAMPTZ,
  discovered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','corroborating','verified','rejected')),
  confidence_score INTEGER NOT NULL DEFAULT 0 CHECK (confidence_score BETWEEN 0 AND 100),
  location_name TEXT,
  location_precision TEXT CHECK (location_precision IN ('city','province','country')),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  location_evidence_url TEXT,
  published_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (
    (latitude IS NULL AND longitude IS NULL) OR
    (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180)
  )
);

CREATE TABLE IF NOT EXISTS incident_evidence (
  id BIGSERIAL PRIMARY KEY,
  candidate_id BIGINT NOT NULL REFERENCES incident_candidates(id) ON DELETE CASCADE,
  source_key TEXT NOT NULL,
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  source_type TEXT NOT NULL
    CHECK (source_type IN ('affected_organization','government','privacy_regulator','law_enforcement','reputable_news','other')),
  evidence_kind TEXT NOT NULL
    CHECK (evidence_kind IN ('incident_confirmation','investigation','impact_details','location_confirmation','claim_only','contradiction')),
  excerpt TEXT NOT NULL DEFAULT '',
  published_at TIMESTAMPTZ,
  retrieved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  independent_of_primary BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE(candidate_id, source_url)
);

CREATE INDEX IF NOT EXISTS incident_candidates_public_idx
  ON incident_candidates(status, incident_date DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS incident_evidence_candidate_idx
  ON incident_evidence(candidate_id, evidence_kind);

-- Source registry records official places to discover primary incident disclosures.
CREATE TABLE IF NOT EXISTS incident_source_registry (
  source_key TEXT PRIMARY KEY,
  source_name TEXT NOT NULL,
  source_type TEXT NOT NULL
    CHECK (source_type IN ('affected_organization','government','privacy_regulator','law_enforcement','reputable_news','other')),
  discovery_url TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  notes TEXT NOT NULL DEFAULT '',
  last_checked_at TIMESTAMPTZ,
  last_success_at TIMESTAMPTZ,
  last_error TEXT
);

INSERT INTO incident_source_registry
  (source_key, source_name, source_type, discovery_url, notes)
VALUES
  ('opc-canada', 'Office of the Privacy Commissioner of Canada', 'privacy_regulator',
   'https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/',
   'Federal privacy investigations and published findings; confirm incident details in the source document.'),
  ('oipc-alberta', 'Office of the Information and Privacy Commissioner of Alberta', 'privacy_regulator',
   'https://oipc.ab.ca/decisions/breach-notification-decisions/',
   'Published breach notification decisions; distinguish cybersecurity incidents from non-cyber privacy events.'),
  ('ipc-ontario', 'Information and Privacy Commissioner of Ontario', 'privacy_regulator',
   'https://www.ipc.on.ca/en/cases-of-note',
   'Published case decisions and cybersecurity incident findings.'),
  ('cyber-centre', 'Canadian Centre for Cyber Security', 'government',
   'https://www.cyber.gc.ca/en/alerts-advisories',
   'Official alerts/advisories are threat intelligence, not automatically confirmation of a victim incident.')
ON CONFLICT (source_key) DO UPDATE SET
  source_name=EXCLUDED.source_name, source_type=EXCLUDED.source_type,
  discovery_url=EXCLUDED.discovery_url, notes=EXCLUDED.notes;
