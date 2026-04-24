-- ComplyAI Database Schema
-- Product Sales & Compliance System

-- Laws / Legal Knowledge Base
CREATE TABLE IF NOT EXISTS laws (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    article     TEXT NOT NULL,
    description TEXT NOT NULL,
    requirement TEXT NOT NULL,
    region      TEXT NOT NULL CHECK(region IN ('EU', 'US', 'IN', 'GLOBAL'))
);

-- Many-to-many: each law can be triggered by multiple violation triggers
CREATE TABLE IF NOT EXISTS law_triggers (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    law_id      TEXT NOT NULL,
    trigger_key TEXT NOT NULL,
    FOREIGN KEY (law_id) REFERENCES laws(id) ON DELETE CASCADE
);

-- Compliance Reports
CREATE TABLE IF NOT EXISTS compliance_reports (
    id                      TEXT PRIMARY KEY,
    product_name            TEXT NOT NULL,
    timestamp               TEXT NOT NULL,
    overall_score           INTEGER NOT NULL CHECK(overall_score >= 0 AND overall_score <= 100),
    confidence_score        INTEGER NOT NULL,
    risk_level              TEXT NOT NULL,
    total_features_analyzed INTEGER NOT NULL,
    regions                 TEXT NOT NULL,   -- JSON array string e.g. '["EU","US"]'
    anonymized              INTEGER NOT NULL DEFAULT 0
);

-- Violations linked to a compliance report
CREATE TABLE IF NOT EXISTS violations (
    id                  TEXT PRIMARY KEY,
    report_id           TEXT NOT NULL,
    feature_id          TEXT NOT NULL,
    feature_name        TEXT NOT NULL,
    law_id              TEXT NOT NULL,
    law_name            TEXT NOT NULL,
    article             TEXT NOT NULL,
    explanation         TEXT NOT NULL,
    evidence            TEXT NOT NULL,
    severity            TEXT NOT NULL CHECK(severity IN ('low', 'moderate', 'high', 'critical')),
    validated_by_critic INTEGER NOT NULL DEFAULT 0,
    critic_notes        TEXT,
    remedy_hint         TEXT,
    FOREIGN KEY (report_id) REFERENCES compliance_reports(id) ON DELETE CASCADE,
    FOREIGN KEY (law_id)    REFERENCES laws(id)
);

-- Report history for tracking compliance evolution over time
CREATE TABLE IF NOT EXISTS report_history (
    id               TEXT PRIMARY KEY,
    product_name     TEXT NOT NULL,
    timestamp        TEXT NOT NULL,
    score            INTEGER NOT NULL,
    violations_count INTEGER NOT NULL,
    features_added   TEXT    -- JSON array string
);

-- Index for fast region-based law lookups
CREATE INDEX IF NOT EXISTS idx_laws_region ON laws(region);
CREATE INDEX IF NOT EXISTS idx_law_triggers_key ON law_triggers(trigger_key);
CREATE INDEX IF NOT EXISTS idx_violations_report ON violations(report_id);
CREATE INDEX IF NOT EXISTS idx_report_history_product ON report_history(product_name);
