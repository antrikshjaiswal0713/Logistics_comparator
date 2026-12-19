-- Shipora Phase 4C-3C: Persistent Per-User API Rate Limiting
-- Migration draft only: review carefully and apply manually via Supabase SQL Editor
-- or approved migration workflow. Do not grant direct table access to client roles.

-- 1. Rate-limit state table (single row per authenticated user and endpoint)
-- Stores no shipment PINs, addresses, parcel dimensions, or personal profile fields.
-- Fail fast without IF NOT EXISTS: unlike manual re-runnable 0001/0002 drafts, this
-- security-critical table must abort if an unexpected pre-existing relation exists.
CREATE TABLE public.api_rate_limits (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL CHECK (endpoint IN ('compare-rates')),
  window_started_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.clock_timestamp(),
  request_count INTEGER NOT NULL DEFAULT 1 CHECK (request_count >= 1),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.clock_timestamp(),
  PRIMARY KEY (user_id, endpoint)
);

-- Supports periodic cleanup/inspection of inactive user windows (e.g. older than 30 days)
CREATE INDEX api_rate_limits_updated_at_idx
  ON public.api_rate_limits (updated_at);

-- Enable Row Level Security.
-- Ownership assumption: under Supabase's migration workflow (SQL Editor or `supabase db push`),
-- this migration runs as the trusted `postgres` role, which owns both `public.api_rate_limits`
-- and `public.consume_compare_rates_rate_limit()`. Because FORCE ROW LEVEL SECURITY is omitted,
-- the trusted owner role executing the SECURITY DEFINER RPC can maintain rows while client
-- roles remain blocked by default-deny RLS and revoked table privileges.
ALTER TABLE public.api_rate_limits ENABLE ROW LEVEL SECURITY;

-- Security boundary: revoke all direct table privileges from client-facing roles
-- and define no permissive RLS policies for anon/authenticated.
-- If authenticated users had UPDATE or DELETE table access, they could reset their own
-- counters directly via PostgREST using their browser JWT.
REVOKE ALL ON TABLE public.api_rate_limits FROM PUBLIC;
REVOKE ALL ON TABLE public.api_rate_limits FROM anon;
REVOKE ALL ON TABLE public.api_rate_limits FROM authenticated;

-- 2. Atomic per-user fixed-window rate-limit check-and-consume RPC
-- Initial policy: max 10 requests per 60-second window per authenticated user.
-- Identity, quota limits, and timestamps are enforced strictly inside Postgres so
-- callers cannot supply another user's UUID, raise limits, or forge window times.
CREATE FUNCTION public.consume_compare_rates_rate_limit()
RETURNS TABLE (
  allowed BOOLEAN,
  request_count INTEGER,
  max_requests INTEGER,
  remaining INTEGER,
  retry_after_seconds INTEGER,
  window_started_at TIMESTAMPTZ,
  window_reset_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_endpoint CONSTANT TEXT := 'compare-rates';
  v_max_requests CONSTANT INTEGER := 10;
  v_window_seconds CONSTANT INTEGER := 60;
  v_window_interval CONSTANT INTERVAL := pg_catalog.make_interval(secs => v_window_seconds::DOUBLE PRECISION);
  v_now TIMESTAMPTZ;
  v_row public.api_rate_limits%ROWTYPE;
  v_reset_at TIMESTAMPTZ;
BEGIN
  -- Reject unauthenticated or missing JWT context
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required'
      USING ERRCODE = '42501';
  END IF;

  -- Serialize concurrent calls for the same (user_id, endpoint) pair for the
  -- duration of this transaction so parallel bursts cannot race on first-insert
  -- or bypass the 10-request ceiling.
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_endpoint || ':' || v_user_id::TEXT, 0)
  );

  v_now := pg_catalog.clock_timestamp();

  SELECT rl.*
  INTO v_row
  FROM public.api_rate_limits AS rl
  WHERE rl.user_id = v_user_id
    AND rl.endpoint = v_endpoint
  FOR UPDATE;

  -- First-ever request for this user & endpoint
  IF NOT FOUND THEN
    INSERT INTO public.api_rate_limits (
      user_id,
      endpoint,
      window_started_at,
      request_count,
      updated_at
    )
    VALUES (
      v_user_id,
      v_endpoint,
      v_now,
      1,
      v_now
    )
    RETURNING * INTO v_row;

    v_reset_at := v_row.window_started_at + v_window_interval;

    RETURN QUERY SELECT
      TRUE,
      v_row.request_count,
      v_max_requests,
      GREATEST(0, v_max_requests - v_row.request_count),
      0,
      v_row.window_started_at,
      v_reset_at;
    RETURN;
  END IF;

  -- Window expired: reset counter to 1 and start a fresh 60-second window
  IF v_row.window_started_at + v_window_interval <= v_now THEN
    UPDATE public.api_rate_limits AS rl
    SET
      window_started_at = v_now,
      request_count = 1,
      updated_at = v_now
    WHERE rl.user_id = v_user_id
      AND rl.endpoint = v_endpoint
    RETURNING * INTO v_row;

    v_reset_at := v_row.window_started_at + v_window_interval;

    RETURN QUERY SELECT
      TRUE,
      v_row.request_count,
      v_max_requests,
      GREATEST(0, v_max_requests - v_row.request_count),
      0,
      v_row.window_started_at,
      v_reset_at;
    RETURN;
  END IF;

  -- Active window with available quota: increment atomically
  IF v_row.request_count < v_max_requests THEN
    UPDATE public.api_rate_limits AS rl
    SET
      request_count = rl.request_count + 1,
      updated_at = v_now
    WHERE rl.user_id = v_user_id
      AND rl.endpoint = v_endpoint
    RETURNING * INTO v_row;

    v_reset_at := v_row.window_started_at + v_window_interval;

    RETURN QUERY SELECT
      TRUE,
      v_row.request_count,
      v_max_requests,
      GREATEST(0, v_max_requests - v_row.request_count),
      0,
      v_row.window_started_at,
      v_reset_at;
    RETURN;
  END IF;

  -- Quota exhausted: do NOT increment request_count; return retry guidance
  v_reset_at := v_row.window_started_at + v_window_interval;

  RETURN QUERY SELECT
    FALSE,
    v_row.request_count,
    v_max_requests,
    0,
    GREATEST(1, pg_catalog.ceil(EXTRACT(EPOCH FROM (v_reset_at - v_now)))::INTEGER),
    v_row.window_started_at,
    v_reset_at;
END;
$$;

-- Restrict RPC execution strictly to authenticated users
REVOKE ALL ON FUNCTION public.consume_compare_rates_rate_limit() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.consume_compare_rates_rate_limit() FROM anon;
GRANT EXECUTE ON FUNCTION public.consume_compare_rates_rate_limit() TO authenticated;

-- Retention note:
-- Row count is bounded to at most one row per (user_id, endpoint) and removed automatically
-- on user deletion via ON DELETE CASCADE. Inactive stale rows can optionally be pruned via
-- an administrative job (never exposed to client roles), e.g.:
--   DELETE FROM public.api_rate_limits WHERE updated_at < NOW() - INTERVAL '30 days';
