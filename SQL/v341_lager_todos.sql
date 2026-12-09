-- Planning v341. Kör före de nya programfilerna. Kan köras flera gånger.
BEGIN;
ALTER TABLE public.lanseringsplan
  ADD COLUMN IF NOT EXISTS visa_lager boolean NOT NULL DEFAULT true;

-- Säker komplettering om TODO-migrationen från v339 inte har körts.
ALTER TABLE public.planning_view_todos
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'gray';
COMMIT;
NOTIFY pgrst, 'reload schema';
