-- Add New Zealand, the only country in documentation/ratings/cultural-groups-v1.csv without a
-- cuisine row, and put it in its sheet group (British Isles & Anglosphere, cultural-v1).
-- Parent: Oceania, beside Australian. Looked up by slug; idempotent.

INSERT INTO public.restaurant_cuisines (name, slug, description, parent_id, flag_url)
SELECT 'New Zealand', 'new-zealand', 'Cuisine of New Zealand', r.id, 'https://flagcdn.com/nz.svg'
FROM public.restaurant_cuisines r
WHERE r.slug = 'oceania' AND r.parent_id IS NULL
  AND NOT EXISTS (SELECT 1 FROM public.restaurant_cuisines WHERE slug = 'new-zealand');

INSERT INTO public.reviewer_group_members (group_id, cuisine_id, sort_order)
SELECT g.id, c.id,
       COALESCE((SELECT max(m.sort_order) + 1 FROM public.reviewer_group_members m WHERE m.group_id = g.id), 0)
FROM public.reviewer_groups g
JOIN public.restaurant_cuisines c ON c.slug = 'new-zealand' AND c.parent_id IS NOT NULL
WHERE g.slug = 'cultural-anglosphere'
ON CONFLICT (group_id, cuisine_id) DO NOTHING;
