DROP INDEX IF EXISTS public.idx_rg_collection;
ALTER TABLE public.reviewer_groups DROP COLUMN IF EXISTS collection;
