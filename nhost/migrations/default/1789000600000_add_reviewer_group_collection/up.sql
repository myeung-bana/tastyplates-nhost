-- Reviewer groups: optional `collection` key, so a seeded set of groups (e.g. 'cultural-v1') can be
-- scored together and kept apart from hand-made groups. Null = hand-made group.
-- Spec: documentation/ratings/palate-groups.md (workspace root). Admin only. Idempotent.

ALTER TABLE public.reviewer_groups ADD COLUMN IF NOT EXISTS collection text;

CREATE INDEX IF NOT EXISTS idx_rg_collection
  ON public.reviewer_groups (collection, is_active, sort_order);
