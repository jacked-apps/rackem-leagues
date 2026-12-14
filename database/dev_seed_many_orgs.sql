-- ============================================================================
-- DEV SEED: 100 fake organizations for Find a League (Ed, 2026-12-08)
-- ============================================================================
--
-- DEV ONLY. Never run this against staging or production.
--
-- Goal: see Find a League (the Player Pool search page, /find) the way it
-- will look with lots of customers: a full "Most active organizations" list
-- and searches that return several results.
--
-- What it makes (the same every run; random() is seeded):
--   * 100 organizations with made-up names, spread over 20 cities
--   * 100 made-up owners (member rows with no login), one per organization,
--     so searching an operator's name finds them
--   * one venue each (name, city, zip), so venue / city / zip search works
--   * 0 to 8 leagues each, mostly small: a few busy organizations and a long
--     tail of quiet ones. About 1 in 5 leagues is finished, which must NOT
--     count toward "leagues running".
--   * Each organization gets its Player Pool automatically (existing trigger);
--     every 10th one is CLOSED, so it must not appear in search or the list.
--
-- What it does NOT make: seasons, teams, players, matches. Find a League only
-- counts leagues, so none of that is needed. Opening one of these
-- organizations as its owner would look empty; nobody can sign in as them.
--
-- Safe to run again: it removes its own earlier rows first.
-- To remove everything it made: database/dev_seed_many_orgs_remove.sql
--
-- Run: paste into Supabase Studio (http://127.0.0.1:54323 → SQL editor), or
--   docker exec -i supabase_db_rackem-leagues psql -U postgres < database/dev_seed_many_orgs.sql
-- ============================================================================

-- Rows this seed made are marked by these emails (used by the remove file).
DELETE FROM organizations WHERE organization_email = 'many-orgs-seed@example.test';
DELETE FROM members WHERE email LIKE 'many-orgs-owner-%@example.test';

SELECT setseed(0.42);

DO $$
DECLARE
  firsts text[] := ARRAY['Mike','Dana','Luis','Tina','Ray','Kim','Joe','Sara','Andre','Beth',
                         'Carlos','Nina','Vic','Pam','Tony','Gina','Hank','Rosa','Earl','Lena'];
  lasts  text[] := ARRAY['Smith','Garcia','Nguyen','Brown','Lopez','Walker','Reed','Patel','Diaz','Cole',
                         'Hughes','Ortiz','Price','Wells','Moreno','Banks','Fox','Rivera','Stone','Burke'];
  words1 text[] := ARRAY['Desert','Valley','Coastal','Bayou','Mountain','Lakeside','River','Sunset',
                         'Northside','Southside','Downtown','Gulf','Prairie','Harbor','Canyon'];
  words2 text[] := ARRAY['Cue Club','8-Ball League','Billiards League','Pool League','Shooters',
                         'Rack Association','9-Ball Tour','Pool Players','Cue Sports','Break League'];
  cities text[] := ARRAY['Mesa','Tempe','Tucson','Phoenix','Austin','Dallas','Houston','El Paso','Tampa','Orlando',
                         'Miami','Jacksonville','Denver','Boulder','Reno','Las Vegas','Boise','Tulsa','Omaha','Mobile'];
  states text[] := ARRAY['AZ','AZ','AZ','AZ','TX','TX','TX','TX','FL','FL',
                         'FL','FL','CO','CO','NV','NV','ID','OK','NE','AL'];
  zips   text[] := ARRAY['85201','85281','85701','85004','78701','75201','77002','79901','33602','32801',
                         '33101','32202','80202','80302','89501','89101','83702','74103','68102','36602'];
  days   text[] := ARRAY['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
  games  text[] := ARRAY['eight_ball','nine_ball','ten_ball'];
  i int; c int; n int; owner uuid; org uuid; oname text;
BEGIN
  FOR i IN 1..100 LOOP
    c := 1 + ((i - 1) % 20);
    INSERT INTO members (first_name, last_name, city, state, email)
    VALUES (firsts[1 + (i * 7) % 20], lasts[1 + (i * 3) % 20], cities[c], states[c],
            format('many-orgs-owner-%s@example.test', i))
    RETURNING id INTO owner;

    -- e.g. "Canyon Cue Club of Tempe"; the city keeps the 150 name combos unique.
    oname := format('%s %s of %s', words1[1 + (i % 15)], words2[1 + ((i / 15) % 10)], cities[c]);
    INSERT INTO organizations (organization_name, organization_address, organization_city, organization_state,
      organization_zip_code, organization_email, organization_phone, stripe_customer_id, payment_method_id,
      card_last4, card_brand, expiry_month, expiry_year, billing_zip, created_by)
    VALUES (oname, format('%s Main St', 100 + i), cities[c], states[c], zips[c], 'many-orgs-seed@example.test',
            '5550000', 'seed', 'seed', '4242', 'visa', 1, 2030, zips[c], owner)
    RETURNING id INTO org;

    INSERT INTO venues (organization_id, name, street_address, city, state, zip_code, phone,
                        bar_box_tables, bar_box_table_numbers)
    VALUES (org, format('%s %s', lasts[1 + (i * 11) % 20],
              (ARRAY['Billiards','Sports Bar','Tavern','Pub','Pool Hall'])[1 + i % 5]),
            format('%s Oak Ave', 200 + i), cities[c], states[c], zips[c], '5550001',
            4, ARRAY[1, 2, 3, 4]);

    -- Mostly quiet, a few busy: random()^2 leans small. 0..8 leagues.
    n := floor(power(random(), 2) * 9)::int;
    INSERT INTO leagues (organization_id, game_type, day_of_week, league_start_date, status)
    SELECT org, games[1 + floor(random() * 3)::int], days[1 + floor(random() * 7)::int], '2026-09-06',
           CASE WHEN random() < 0.8 THEN 'active' ELSE 'completed' END
    FROM generate_series(1, n);

    IF i % 10 = 0 THEN
      UPDATE player_pools SET is_open = false WHERE owner_organization_id = org;
    END IF;
  END LOOP;
END $$;

-- What you should now see on Find a League before typing:
SELECT owner_name, city, state, league_count FROM top_player_pools();
