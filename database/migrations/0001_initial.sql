PRAGMA foreign_keys = ON;
CREATE TABLE semesters (
 id TEXT PRIMARY KEY, label TEXT NOT NULL CHECK(length(label) BETWEEN 1 AND 100),
 active INTEGER NOT NULL DEFAULT 0 CHECK(active IN (0,1)), created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE UNIQUE INDEX one_active_semester ON semesters(active) WHERE active=1;
CREATE TABLE locations (
 id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, label TEXT NOT NULL CHECK(length(label) BETWEEN 1 AND 120),
 room_number TEXT, active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1))
);
CREATE TABLE posts (
 id TEXT PRIMARY KEY, semester_id TEXT NOT NULL REFERENCES semesters(id),
 kind TEXT NOT NULL CHECK(kind IN ('lost','found')), item_type TEXT NOT NULL CHECK(length(item_type) BETWEEN 1 AND 80),
 description TEXT CHECK(length(description)<=2000), location_id TEXT REFERENCES locations(id), event_date TEXT,
 reporter_email TEXT NOT NULL CHECK(length(reporter_email)<=254 AND lower(substr(reporter_email,instr(reporter_email,'@')+1))='gmu.edu' AND instr(reporter_email,'@')>1),
 state TEXT NOT NULL DEFAULT 'posted' CHECK(state IN ('posted','received','resolved')), hidden_at TEXT,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 received_at TEXT, resolved_at TEXT,
 CHECK(kind='lost' OR location_id IS NOT NULL),
 CHECK((state='resolved' AND resolved_at IS NOT NULL) OR (state!='resolved' AND resolved_at IS NULL)),
 CHECK(state!='received' OR received_at IS NOT NULL)
);
CREATE INDEX posts_feed ON posts(semester_id,hidden_at,state,kind,created_at DESC,id);
CREATE INDEX posts_location ON posts(location_id,created_at DESC);
CREATE TABLE responses (
 id TEXT PRIMARY KEY, post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK(kind IN ('claim','finder_response')),
 email TEXT NOT NULL CHECK(length(email)<=254 AND lower(substr(email,instr(email,'@')+1))='gmu.edu' AND instr(email,'@')>1),
 private_detail TEXT CHECK(length(private_detail)<=2000), created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX responses_post ON responses(post_id,created_at);
CREATE TRIGGER response_target_guard BEFORE INSERT ON responses BEGIN
 SELECT CASE WHEN NOT EXISTS (
 SELECT 1 FROM posts p JOIN semesters s ON s.id=p.semester_id
 WHERE p.id=NEW.post_id AND p.hidden_at IS NULL AND p.state!='resolved' AND s.active=1
 AND ((p.kind='found' AND NEW.kind='claim') OR (p.kind='lost' AND NEW.kind='finder_response'))
 ) THEN RAISE(ABORT,'response target is unavailable or incompatible') END;
END;
CREATE TRIGGER responses_immutable BEFORE UPDATE ON responses BEGIN SELECT RAISE(ABORT,'responses are immutable'); END;
CREATE TABLE media (
 id TEXT PRIMARY KEY, post_id TEXT NOT NULL UNIQUE REFERENCES posts(id) ON DELETE CASCADE, object_key TEXT NOT NULL UNIQUE,
 mime_type TEXT NOT NULL CHECK(mime_type IN ('image/jpeg','image/png','image/webp')),
 byte_count INTEGER NOT NULL CHECK(byte_count BETWEEN 1 AND 10000000),
 width INTEGER NOT NULL CHECK(width>0), height INTEGER NOT NULL CHECK(height>0),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), CHECK(width*height<=20000000)
);
CREATE TABLE admin_sessions (
 id TEXT PRIMARY KEY, token_hash TEXT NOT NULL UNIQUE, csrf_token_hash TEXT NOT NULL,
 created_at TEXT NOT NULL, expires_at TEXT NOT NULL CHECK(expires_at>created_at)
);
CREATE INDEX sessions_expiry ON admin_sessions(expires_at);
CREATE TABLE staff_events (
 id TEXT PRIMARY KEY, action TEXT NOT NULL, post_id TEXT REFERENCES posts(id) ON DELETE SET NULL,
 actor TEXT NOT NULL DEFAULT 'shared_admin' CHECK(actor='shared_admin'),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE idempotency_keys (
 key TEXT NOT NULL, operation TEXT NOT NULL, request_digest TEXT NOT NULL, resulting_resource_id TEXT,
 status TEXT NOT NULL CHECK(status IN ('pending','completed')), expires_at TEXT NOT NULL,
 PRIMARY KEY(operation,key)
);
CREATE INDEX idempotency_expiry ON idempotency_keys(expires_at);
CREATE TABLE media_cleanup (
 object_key TEXT PRIMARY KEY, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','processing','failed')),
 attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts>=0), next_attempt_at TEXT NOT NULL,
 lease_expires_at TEXT
);
CREATE TRIGGER enqueue_media_deletion BEFORE DELETE ON media BEGIN
 INSERT OR IGNORE INTO media_cleanup(object_key,next_attempt_at) VALUES(OLD.object_key,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
END;

CREATE TABLE reset_jobs (
 id TEXT PRIMARY KEY, previous_semester_id TEXT NOT NULL, next_semester_id TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('pending','running','completed','failed')),
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
