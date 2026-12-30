-- Development fixtures only. These are not real building locations.
INSERT OR IGNORE INTO semesters(id,label,active) VALUES('local-semester','Local development semester',1);
INSERT OR IGNORE INTO locations(id,slug,label,room_number) VALUES('local-location','test-common-space','TEST ONLY - Common space',NULL);
