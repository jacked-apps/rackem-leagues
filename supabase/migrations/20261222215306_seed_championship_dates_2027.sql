-- Official BCA and APA national championship dates, marked dev_verified so
-- they are authoritative (operators' blackout choices and new seasons'
-- schedules use them instead of community-entered dates).
--
-- Sources, checked 2026-12-22:
--   BCA Pool League World Championships (CSI), Westgate Las Vegas:
--     https://www.playcsipool.com/2027-bcapl-world-championships.html
--     Note BCA moved from May to late Feb / early Mar for 2027. The page also
--     lists 2028-2030 "future dates"; left out until each year is confirmed.
--   APA World Pool Championships, Westgate Las Vegas:
--     https://poolplayers.com/world-pool-championships/
--     8-Ball Aug 3-8, 9-Ball Aug 10-14; the whole event is Aug 3-14.
--     "All dates and times are subject to change."
--
-- ON CONFLICT DO NOTHING: re-running (or a row already typed in by hand
-- with the same dates) changes nothing.
INSERT INTO championship_date_options (organization, year, start_date, end_date, dev_verified)
VALUES
  ('BCA', 2027, '2027-02-23', '2027-03-06', true),
  ('APA', 2027, '2027-08-03', '2027-08-14', true)
ON CONFLICT DO NOTHING;
