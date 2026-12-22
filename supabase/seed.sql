INSERT INTO public.genres (id, name)
VALUES
    ('action', 'Боевик'),
    ('comedy', 'Комедия'),
    ('drama', 'Драма'),
    ('horror', 'Хоррор'),
    ('thriller', 'Триллер'),
    ('fiction', 'Фантастика'),
    ('romance', 'Мелодрама'),
    ('fantasy', 'Фентези'),
    ('mystery', 'Детектив')
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name;npx skills add supabase/agent-skills