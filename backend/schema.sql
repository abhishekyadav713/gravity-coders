-- PostgreSQL schema for WildfireGuard AI. Apply with:  psql -d wildfireguard -f schema.sql
CREATE TABLE forest_zones (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  grid_x        SMALLINT NOT NULL CHECK (grid_x BETWEEN 1 AND 9),
  grid_y        SMALLINT NOT NULL CHECK (grid_y BETWEEN 2 AND 9),
  latitude      DOUBLE PRECISION NOT NULL,
  longitude     DOUBLE PRECISION NOT NULL,
  current_risk  TEXT NOT NULL DEFAULT 'low' CHECK (current_risk IN ('low','moderate','high','very_high')),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE weather_data (
  id           BIGSERIAL PRIMARY KEY,
  zone_id      TEXT NOT NULL REFERENCES forest_zones(id),
  observed_at  TIMESTAMPTZ NOT NULL,
  temp_c       REAL, rh_pct REAL, wind_kmh REAL, rain_mm REAL,
  ffmc REAL, dmc REAL, dc REAL, isi REAL,
  source       TEXT NOT NULL DEFAULT 'manual'
);
CREATE INDEX ON weather_data (zone_id, observed_at DESC);

-- Historical records (e.g. rows of forestfires.csv).
CREATE TABLE fire_records (
  id        BIGSERIAL PRIMARY KEY,
  zone_id   TEXT REFERENCES forest_zones(id),
  grid_x SMALLINT, grid_y SMALLINT,
  month SMALLINT, day TEXT,
  ffmc REAL, dmc REAL, dc REAL, isi REAL,
  temp_c REAL, rh_pct REAL, wind_kmh REAL, rain_mm REAL,
  area_ha   REAL NOT NULL
);

CREATE TABLE risk_predictions (
  id             BIGSERIAL PRIMARY KEY,
  zone_id        TEXT NOT NULL REFERENCES forest_zones(id),
  probability    REAL NOT NULL CHECK (probability BETWEEN 0 AND 1),
  risk_category  TEXT NOT NULL CHECK (risk_category IN ('low','moderate','high','very_high')),
  inputs         JSONB NOT NULL,
  model_name     TEXT NOT NULL,
  model_version  TEXT NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE burned_area_predictions (
  id                  BIGSERIAL PRIMARY KEY,
  zone_id             TEXT NOT NULL REFERENCES forest_zones(id),
  estimated_area_ha   REAL NOT NULL CHECK (estimated_area_ha >= 0),
  inputs              JSONB NOT NULL,
  model_name          TEXT NOT NULL,
  model_version       TEXT NOT NULL,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE alerts (
  id             TEXT PRIMARY KEY,
  zone_id        TEXT NOT NULL REFERENCES forest_zones(id),
  risk_category  TEXT NOT NULL CHECK (risk_category IN ('low','moderate','high','very_high')),
  status         TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','acknowledged','in_progress','resolved')),
  message        TEXT,
  prediction_id  BIGINT REFERENCES risk_predictions(id),
  created_by     TEXT NOT NULL DEFAULT 'rules-engine',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE alert_acknowledgments (
  id               BIGSERIAL PRIMARY KEY,
  alert_id         TEXT NOT NULL REFERENCES alerts(id) ON DELETE CASCADE,
  acknowledged_by  TEXT NOT NULL,
  new_status       TEXT NOT NULL,
  note             TEXT,
  acknowledged_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE response_checklists (
  id            BIGSERIAL PRIMARY KEY,
  zone_id       TEXT REFERENCES forest_zones(id),
  alert_id      TEXT REFERENCES alerts(id),
  item_key      TEXT NOT NULL,
  title         TEXT NOT NULL,
  completed     BOOLEAN NOT NULL DEFAULT FALSE,
  completed_by  TEXT,
  completed_at  TIMESTAMPTZ,
  generated_by  TEXT NOT NULL DEFAULT 'manual'  -- 'manual' | 'template' | 'groq'
);

CREATE TABLE resources (
  id           TEXT PRIMARY KEY,
  category     TEXT NOT NULL,
  total        INTEGER NOT NULL CHECK (total >= 0),
  available    INTEGER NOT NULL CHECK (available >= 0),
  deployed     INTEGER NOT NULL DEFAULT 0,
  maintenance  INTEGER NOT NULL DEFAULT 0,
  zone_ids     TEXT[] NOT NULL DEFAULT '{}'
);
