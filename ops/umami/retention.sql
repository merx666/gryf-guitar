-- Gryf only. The shared Umami 3.5.1 database has no cascading foreign keys.
BEGIN;
SET LOCAL search_path = pg_catalog, public;
SET LOCAL TIME ZONE 'UTC';
SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '45s';
DO $cleanup$
DECLARE
  site CONSTANT uuid := '279a2752-cdfd-4603-a556-f9dcf86e66d3';
  cutoff CONSTANT timestamptz := transaction_timestamp() - interval '90 days';
  n_events integer;
  n_props integer;
  n_sessions integer;
  n_links integer;
  n_attrs integer;
BEGIN
  PERFORM 1 FROM public.website WHERE website_id = site AND domain = 'gryfapp.top'
    AND deleted_at IS NULL AND recorder_enabled IS FALSE FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unexpected Gryf website or recorder setting. No cleanup performed.';
  END IF;

  -- This installation collects only page views, events and session metadata.
  -- Reassess policy before adding recording, revenue or error tracking.
  IF EXISTS (SELECT FROM public.session_replay WHERE website_id = site)
    OR EXISTS (SELECT FROM public.heatmap_event WHERE website_id = site)
    OR EXISTS (SELECT FROM public.error_event WHERE website_id = site)
    OR EXISTS (SELECT FROM public.revenue WHERE website_id = site) THEN
    RAISE EXCEPTION 'Unexpected Gryf data categories. Review retention before proceeding.';
  END IF;

  DELETE FROM public.event_data d
  WHERE d.website_id = site AND (d.created_at < cutoff OR EXISTS (
    SELECT FROM public.website_event e WHERE e.website_id = site
      AND e.event_id = d.website_event_id AND e.created_at < cutoff));
  GET DIAGNOSTICS n_props = ROW_COUNT;
  DELETE FROM public.website_event WHERE website_id = site AND created_at < cutoff;
  GET DIAGNOSTICS n_events = ROW_COUNT;

  DELETE FROM public.session_data WHERE website_id = site AND created_at < cutoff;
  GET DIAGNOSTICS n_attrs = ROW_COUNT;
  DELETE FROM public.session_link WHERE website_id = site AND created_at < cutoff;
  GET DIAGNOSTICS n_links = ROW_COUNT;
  -- A session can span the cutoff. Keep it until its last retained event expires.
  DELETE FROM public.session s
  WHERE s.website_id = site AND s.created_at < cutoff
    AND NOT EXISTS (SELECT FROM public.website_event e WHERE e.website_id = site AND e.session_id = s.session_id)
    AND NOT EXISTS (SELECT FROM public.session_data d WHERE d.website_id = site AND d.session_id = s.session_id)
    AND NOT EXISTS (SELECT FROM public.session_link l WHERE l.website_id = site AND l.session_id = s.session_id);
  GET DIAGNOSTICS n_sessions = ROW_COUNT;
  RAISE NOTICE 'Gryf cutoff UTC %, removed events %, properties %, sessions %, attributes %, links %',
    cutoff, n_events, n_props, n_sessions, n_attrs, n_links;
END
$cleanup$;
COMMIT;
