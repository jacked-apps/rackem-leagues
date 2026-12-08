-- ============================================================================
-- Remove the 100 fake organizations made by database/dev_seed_many_orgs.sql
-- ============================================================================
--
-- DEV ONLY. Deletes only rows that seed marked with its emails. Their leagues,
-- venues, staff rows and Player Pools go with the organizations (cascade).
-- Nothing else in the database is touched.
-- ============================================================================

DELETE FROM organizations WHERE organization_email = 'many-orgs-seed@example.test';
DELETE FROM members WHERE email LIKE 'many-orgs-owner-%@example.test';

SELECT count(*) AS organizations_left FROM organizations;
