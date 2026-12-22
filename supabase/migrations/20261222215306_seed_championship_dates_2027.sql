-- Official BCA and APA national championship dates, marked dev_verified so
-- they are authoritative (operators' blackout choices and new seasons'
-- schedules use them instead of community-entered dates).
--
-- Sources, checked 2026-12-22:
--   BCA Pool League World Championships (CSI), Westgate Las Vegas:
--     https://www.playcsipool.com/2027-bcapl-world-championships.html
--     2027 is the event page; 2028-2030 are its "Future dates" list.
--     Note BCA moved from May to late Feb / early Mar starting 2027.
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
  ('BCA', 2028, '2028-02-29', '2028-03-11', true),
  ('BCA', 2029, '2029-02-27', '2029-03-10', true),
  ('BCA', 2030, '2030-02-19', '2030-03-02', true),
  ('APA', 2027, '2027-08-03', '2027-08-14', true)
ON CONFLICT DO NOTHING;
