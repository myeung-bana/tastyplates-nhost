DELETE FROM public.reviewer_group_members
WHERE cuisine_id IN (SELECT id FROM public.restaurant_cuisines WHERE slug = 'new-zealand');
DELETE FROM public.restaurant_cuisines WHERE slug = 'new-zealand';
