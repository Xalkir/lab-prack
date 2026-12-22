
-- =========================================
-- 1. Справочник жанров
-- =========================================

create table public.genres (
    id text primary key,
    name text not null unique,

    constraint genres_id_not_blank
        check (id = btrim(id) and id <> ''),

    constraint genres_name_not_blank
        check (name = btrim(name) and name <> '')
);

-- =========================================
-- 2. Основная таблица фильмов и сериалов
-- =========================================

create table public.media_entries (
    id uuid primary key default gen_random_uuid(),

    owner_id uuid not null
        references auth.users(id) on delete cascade,

    genre_id text not null
        references public.genres(id)
        on update cascade
        on delete restrict,

    title text not null,
    description text not null default '',
    type text not null,
    year integer not null,
    rating numeric(3,1) not null,
    country text not null,

    created_at timestamptz not null default now(),

    constraint media_title_length
        check (char_length(btrim(title)) between 2 and 100),

    constraint media_type_allowed
        check (type in ('movie', 'series')),

    constraint media_year_allowed
        check (year >= 1888),

    constraint media_rating_allowed
        check (rating between 0 and 10),

    constraint media_country_not_blank
        check (country = btrim(country) and country <> '')
);

-- =========================================
-- 3. Включение Row Level Security
-- =========================================

alter table public.genres enable row level security;
alter table public.media_entries enable row level security;

-- =========================================
-- 4. Настройка прав доступа
-- =========================================

revoke all on table public.genres
from anon, authenticated;

revoke all on table public.media_entries
from anon, authenticated;

-- Разрешаем только чтение справочника жанров

grant select on table public.genres
to anon, authenticated;

create policy "genres are publicly readable"
on public.genres
for select
to anon, authenticated
using (true);
