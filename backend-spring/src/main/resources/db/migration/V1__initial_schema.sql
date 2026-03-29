-- ============================================================
-- V1: Initial Schema — Executive Calendar App
-- PostgreSQL (ANSI-compatible for later migration to MySQL)
-- ============================================================

-- ────────────────────────────────────────
-- Application Users (Google SSO)
-- ────────────────────────────────────────
CREATE TABLE app_users (
    id          BIGSERIAL PRIMARY KEY,
    google_id   VARCHAR(255) UNIQUE NOT NULL,
    email       VARCHAR(255) UNIQUE NOT NULL,
    name        VARCHAR(255),
    picture_url TEXT,
    role        VARCHAR(50) NOT NULL DEFAULT 'VIEWER', -- ADMIN | VIEWER
    is_active   BOOLEAN NOT NULL DEFAULT TRUE,
    last_login  TIMESTAMP,
    created_at  TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ────────────────────────────────────────
-- Executive Registry
-- ────────────────────────────────────────
CREATE TABLE executives (
    id              BIGSERIAL PRIMARY KEY,
    email           VARCHAR(255) UNIQUE NOT NULL,  -- Google Calendar ID
    name            VARCHAR(255),
    title           VARCHAR(255),
    department      VARCHAR(255),
    photo_url       TEXT,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    display_order   INT NOT NULL DEFAULT 0,
    last_synced_at  TIMESTAMP,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ────────────────────────────────────────
-- Synced Calendar Events (cache from Google Calendar)
-- ────────────────────────────────────────
CREATE TABLE calendar_events (
    id                  BIGSERIAL PRIMARY KEY,
    google_event_id     VARCHAR(512) UNIQUE NOT NULL,
    executive_id        BIGINT NOT NULL REFERENCES executives(id) ON DELETE CASCADE,
    event_title         TEXT,
    event_type          VARCHAR(50) NOT NULL,   -- PTO | OOO | TRAVEL | HOLIDAY | OTHER
    start_date          DATE NOT NULL,
    end_date            DATE NOT NULL,
    all_day             BOOLEAN NOT NULL DEFAULT TRUE,
    start_time          TIME,                   -- For partial-day events
    end_time            TIME,
    destination         TEXT,                   -- For TRAVEL events
    raw_description     TEXT,
    google_calendar_id  VARCHAR(255),
    synced_at           TIMESTAMP NOT NULL DEFAULT NOW(),
    created_at          TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_calendar_events_executive_id ON calendar_events(executive_id);
CREATE INDEX idx_calendar_events_dates        ON calendar_events(start_date, end_date);
CREATE INDEX idx_calendar_events_type         ON calendar_events(event_type);

-- ────────────────────────────────────────
-- Per-user Dashboard Preferences (checkbox states)
-- ────────────────────────────────────────
CREATE TABLE user_preferences (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    executive_id    BIGINT NOT NULL REFERENCES executives(id) ON DELETE CASCADE,
    is_visible      BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, executive_id)
);

-- ────────────────────────────────────────
-- Email Digest Subscriptions
-- ────────────────────────────────────────
CREATE TABLE email_subscriptions (
    id              BIGSERIAL PRIMARY KEY,
    email           VARCHAR(255) NOT NULL,         -- Recipient email
    name            VARCHAR(255),
    periodicity     VARCHAR(50) NOT NULL DEFAULT 'DAILY',  -- DAILY | WEEKLY | NONE
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    -- Unsubscribe token (UUID, for one-click unsubscribe links in emails)
    unsubscribe_token VARCHAR(255) UNIQUE NOT NULL,
    last_sent_at    TIMESTAMP,
    added_by        VARCHAR(255),                  -- email of admin who added them
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE(email)
);

-- ────────────────────────────────────────
-- Email Digest Send Log
-- ────────────────────────────────────────
CREATE TABLE email_log (
    id              BIGSERIAL PRIMARY KEY,
    subscription_id BIGINT REFERENCES email_subscriptions(id),
    sent_to         VARCHAR(255) NOT NULL,
    period_start    DATE,
    period_end      DATE,
    subject         TEXT,
    status          VARCHAR(50) NOT NULL DEFAULT 'SENT',  -- SENT | FAILED
    error_message   TEXT,
    sent_at         TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_email_log_sent_at ON email_log(sent_at);

-- ────────────────────────────────────────
-- Calendar Sync Audit Log
-- ────────────────────────────────────────
CREATE TABLE sync_log (
    id              BIGSERIAL PRIMARY KEY,
    executive_id    BIGINT REFERENCES executives(id),
    executive_email VARCHAR(255),
    events_found    INT DEFAULT 0,
    events_created  INT DEFAULT 0,
    events_updated  INT DEFAULT 0,
    events_deleted  INT DEFAULT 0,
    status          VARCHAR(50) NOT NULL,  -- SUCCESS | FAILED | PARTIAL
    error_message   TEXT,
    started_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    completed_at    TIMESTAMP
);
