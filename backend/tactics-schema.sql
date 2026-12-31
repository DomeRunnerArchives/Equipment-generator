-- Sundered Steps: Cloudflare D1 migration (not applied automatically).
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS tactic_decks (
 gang_id TEXT PRIMARY KEY,
 gang_name TEXT NOT NULL,
 house TEXT NOT NULL,
 initialized_at TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS tactic_catalog (
 tactic_id TEXT PRIMARY KEY,
 house TEXT NOT NULL CHECK(house IN ('General','Escher','Orlock','Goliath')),
 roll_code TEXT NOT NULL,
 name TEXT NOT NULL,
 source TEXT NOT NULL,
 UNIQUE(house,roll_code)
);
CREATE TABLE IF NOT EXISTS tactic_events (
 event_id TEXT PRIMARY KEY,
 gang_id TEXT NOT NULL REFERENCES tactic_decks(gang_id),
 reason TEXT NOT NULL,
 cycle INTEGER CHECK(cycle BETWEEN 1 AND 10),
 entitlement_key TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(gang_id,entitlement_key)
);
CREATE TABLE IF NOT EXISTS tactic_event_cards (
 event_id TEXT NOT NULL REFERENCES tactic_events(event_id),
 tactic_id TEXT NOT NULL REFERENCES tactic_catalog(tactic_id),
 operation TEXT NOT NULL CHECK(operation IN ('add','remove')),
 PRIMARY KEY(event_id,tactic_id)
);
CREATE TABLE IF NOT EXISTS tactic_owned (
 gang_id TEXT NOT NULL REFERENCES tactic_decks(gang_id),
 tactic_id TEXT NOT NULL REFERENCES tactic_catalog(tactic_id),
 acquired_event TEXT NOT NULL REFERENCES tactic_events(event_id),
 PRIMARY KEY(gang_id,tactic_id)
);
CREATE TABLE IF NOT EXISTS tactic_discord_outbox (
 event_id TEXT PRIMARY KEY REFERENCES tactic_events(event_id),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sending','confirmed','uncertain')),
 discord_message_id TEXT,
 attempts INTEGER NOT NULL DEFAULT 0,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS tactic_events_gang ON tactic_events(gang_id,created_at);
-- Worker must write event, ownership and outbox in one atomic D1 batch.
-- Entitlement keys must be server-derived; never accept arbitrary keys as proof.
-- Discord uncertain delivery must be reconciled before retrying.
