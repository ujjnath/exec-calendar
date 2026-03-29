-- ============================================================
-- V2: Seed Data — Executive Registry + Initial Email Subscription
-- ============================================================

-- ────────────────────────────────────────
-- Seed Executives (8 myKaarma senior team members)
-- Google Calendar IDs = their email addresses
-- ────────────────────────────────────────
INSERT INTO executives (email, name, title, department, display_order, is_active) VALUES
    ('Jeff.Ranalli@mykaarma.com',    'Jeff Ranalli',    'President',                        'Executive',   1, TRUE),
    ('gaurav.sharma@mykaarma.com',   'Gaurav Sharma',   'Chief Executive Officer',          'Executive',   2, TRUE),
    ('mark.bures@mykaarma.com',      'Mark Bures',      'Chief Financial Officer',          'Finance',     3, TRUE),
    ('Kiran.Udeshi@mykaarma.com',    'Kiran Udeshi',    'Chief Technology Officer',         'Technology',  4, TRUE),
    ('Animesh.Pathak@mykaarma.com',  'Animesh Pathak',  'VP Engineering',                   'Engineering', 5, TRUE),
    ('Mike.Sailor@mykaarma.com',     'Mike Sailor',     'VP Sales',                         'Sales',       6, TRUE),
    ('Mike.Reeves@mykaarma.com',     'Mike Reeves',     'VP Customer Success',              'Customer',    7, TRUE),
    ('Garrett.Jockel@mykaarma.com',  'Garrett Jockel',  'VP Marketing',                     'Marketing',   8, TRUE)
ON CONFLICT (email) DO NOTHING;

-- ────────────────────────────────────────
-- Seed Initial Email Subscription (Admin user)
-- ────────────────────────────────────────
INSERT INTO email_subscriptions (email, name, periodicity, is_active, unsubscribe_token, added_by) VALUES
    ('ujj.nath@mykaarma.com', 'Ujj Nath', 'DAILY', TRUE,
     gen_random_uuid()::TEXT, 'system')
ON CONFLICT (email) DO NOTHING;
