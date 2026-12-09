-- Run before deploying Planning v344. Existing data is preserved.
BEGIN;
ALTER TABLE public.lanseringsplan
  ADD COLUMN IF NOT EXISTS shopify_spec text NOT NULL DEFAULT 'gray';
COMMIT;
NOTIFY pgrst, 'reload schema';
