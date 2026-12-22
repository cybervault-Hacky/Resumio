INSERT INTO "templates" ("id", "name", "tier", "sort_order") VALUES
	('professional-ats', 'Professional ATS', 'free', 1),
	('modern-minimal', 'Modern Minimal', 'free', 2),
	('executive', 'Executive Professional', 'pro', 3)
ON CONFLICT ("id") DO NOTHING;
