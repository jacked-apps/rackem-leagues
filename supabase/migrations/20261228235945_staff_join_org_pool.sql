-- Staff are in their organization's Player Pool too (Ed 2026-12-28).
--
-- Ed: being in an organization's pool means "connected to / available to this
-- organization", and the pool is where you look people up (adding to a team,
-- adding staff), instead of searching every registered player worldwide. Staff
-- belong to the organization, so they're in it. Most staff play anyway (they
-- already joined through 20261228232533); a staff member who doesn't gets the
-- new source 'staff', so the operator's list labels them "Staff".
--
-- 1. Source 'staff'.
-- 2. Trigger on organization_staff: a new staff member joins the pool. Same
--    rules as team players: never re-adds someone who removed themselves,
--    keeps an operator's hide, turns a 'previous' row into 'staff'. Someone
--    already in the pool another way keeps their source.
-- 3. One-time sweep of current staff.

-- 1 ---------------------------------------------------------------------------
ALTER TABLE public.player_pool_members DROP CONSTRAINT player_pool_members_source_check;
ALTER TABLE public.player_pool_members ADD CONSTRAINT player_pool_members_source_check
  CHECK (source = ANY (ARRAY['prospect'::text, 'invited'::text, 'previous'::text, 'team'::text, 'staff'::text]));

-- 2 ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trg_staff_to_org_pool()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO player_pool_members (pool_id, member_id, source)
  SELECT pp.id, NEW.member_id, 'staff'
    FROM player_pools pp
   WHERE pp.owner_organization_id = NEW.organization_id AND pp.pool_type = 'organization'
  ON CONFLICT (pool_id, member_id) DO UPDATE
    SET source = 'staff', updated_at = now()
    WHERE player_pool_members.source = 'previous';
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_organization_staff_to_org_pool ON public.organization_staff;
CREATE TRIGGER trg_organization_staff_to_org_pool
  AFTER INSERT OR UPDATE OF member_id, organization_id ON public.organization_staff
  FOR EACH ROW EXECUTE FUNCTION public.trg_staff_to_org_pool();

-- 3 ---------------------------------------------------------------------------
INSERT INTO player_pool_members (pool_id, member_id, source)
SELECT DISTINCT pp.id, os.member_id, 'staff'
  FROM organization_staff os
  JOIN player_pools pp ON pp.owner_organization_id = os.organization_id AND pp.pool_type = 'organization'
ON CONFLICT (pool_id, member_id) DO UPDATE
  SET source = 'staff', updated_at = now()
  WHERE player_pool_members.source = 'previous';
