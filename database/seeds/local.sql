-- Local-only semester. Keep production semester setup separate.
INSERT OR IGNORE INTO semesters(id,label,active) VALUES('local-semester','Local development semester',1);
-- Retire the original placeholder without deleting posts that may reference it.
UPDATE locations SET active = 0 WHERE id = 'local-location';
