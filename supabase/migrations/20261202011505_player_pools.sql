-- Migration: Player Pool, Unit U1a (tables, auto-create, staff check)
--
-- A Player Pool is the list of players an owner can build teams from: new
-- people who asked, people the owner invited, and everyone who has ever played
-- for them. Plan: docs/plans/2026-12-01-001-feat-player-pool-plan.md.
--
--   player_pools         one row per pool. Typed:
--                          organization -> owned by an organization (Part 1)
--                          tournament   -> owned by a director (later; replaces bracket_roster)
--                          personal     -> owned by a player (later; Ed's friend list)
--                        One pool per owner per type.
--   player_pool_members  one row per player who asked, was invited, or that the
--                        owner hid / wrote a note about. "Previous players" are
--                        NOT copied here: they come live from team history, and
--                        only get a row once the owner hides them or adds a note.
--
-- Not named "hopper": bracket_hopper is one tournament's sign-up sheet.
-- RLS stays off (dev convention); the SECURITY DEFINER RPCs are the boundary.

-- ============================================================================
-- player_pools
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.player_pools (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pool_type             text NOT NULL,
  owner_organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  owner_member_id       uuid REFERENCES public.members(id) ON DELETE CASCADE,
  -- Open = shows up in search. Organization pools default OPEN (Ed: LOs want
  -- to grow); a closed pool is still reachable through its link.
  is_open               boolean NOT NULL DEFAULT true,
  -- The secret part of the owner's share link / QR code.
  join_token            uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT player_pools_type_check
    CHECK (pool_type IN ('organization', 'tournament', 'personal')),
  -- The owner must match the type: organizations own organization pools,
  -- people own the other two. Exactly one owner column is set.
  CONSTRAINT player_pools_owner_matches_type CHECK (
    (pool_type = 'organization' AND owner_organization_id IS NOT NULL AND owner_member_id IS NULL)
    OR (pool_type IN ('tournament', 'personal') AND owner_member_id IS NOT NULL AND owner_organization_id IS NULL)
  )
);

-- One pool per owner per type (NULLs in the other owner column don't collide).
CREATE UNIQUE INDEX IF NOT EXISTS player_pools_one_per_org
  ON public.player_pools (pool_type, owner_organization_id) WHERE owner_organization_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS player_pools_one_per_member
  ON public.player_pools (pool_type, owner_member_id) WHERE owner_member_id IS NOT NULL;

-- ============================================================================
-- player_pool_members
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.player_pool_members (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pool_id       uuid NOT NULL REFERENCES public.player_pools(id) ON DELETE CASCADE,
  member_id     uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  -- How they came in: search (prospect), the owner's link (invited), or a
  -- previous player the owner hid / noted (previous).
  source        text NOT NULL,
  nights        text[] NOT NULL DEFAULT '{}',
  looking_for   text,
  player_note   text,
  owner_note    text,
  hidden        boolean NOT NULL DEFAULT false,
  hidden_at     timestamptz,
  -- The PLAYER asked not to be contacted (hidden is the OWNER's choice).
  opted_out     boolean NOT NULL DEFAULT false,
  requested_at  timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT player_pool_members_unique UNIQUE (pool_id, member_id),
  CONSTRAINT player_pool_members_source_check CHECK (source IN ('prospect', 'invited', 'previous')),
  CONSTRAINT player_pool_members_looking_for_check
    CHECK (looking_for IS NULL OR looking_for IN ('need_team', 'have_team', 'sub_only')),
  CONSTRAINT player_pool_members_nights_check CHECK (
    nights <@ ARRAY['monday','tuesday','wednesday','thursday','friday','saturday','sunday']::text[]
  )
);
CREATE INDEX IF NOT EXISTS player_pool_members_member_idx ON public.player_pool_members (member_id);

-- ============================================================================
-- Every organization gets its pool automatically (new + existing)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.create_organization_player_pool()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO player_pools (pool_type, owner_organization_id)
  VALUES ('organization', NEW.id)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS organizations_create_player_pool ON public.organizations;
CREATE TRIGGER organizations_create_player_pool
  AFTER INSERT ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.create_organization_player_pool();

INSERT INTO public.player_pools (pool_type, owner_organization_id)
SELECT 'organization', o.id FROM public.organizations o
ON CONFLICT DO NOTHING;

-- ============================================================================
-- Staff check: may the signed-in caller manage this pool?
-- Organization pool -> any staff of that organization (owner, admin, league rep).
-- Person-owned pool -> only that person.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_player_pool_staff(p_pool_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM player_pools p
    WHERE p.id = p_pool_id
      AND (
        p.owner_member_id = get_current_member_id()
        OR EXISTS (
          SELECT 1 FROM organization_staff s
          WHERE s.organization_id = p.owner_organization_id
            AND s.member_id = get_current_member_id()
        )
      )
  );
$$;

REVOKE ALL ON FUNCTION public.is_player_pool_staff(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_player_pool_staff(uuid) TO authenticated;
