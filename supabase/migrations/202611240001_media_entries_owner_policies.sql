
-- Устанавливаем текущего авторизованного пользователя
-- владельцем новой записи по умолчанию.
ALTER TABLE public.media_entries
  ALTER COLUMN owner_id SET DEFAULT auth.uid();

-- Отзываем прежние права доступа.
REVOKE ALL ON TABLE public.media_entries
  FROM anon, authenticated;

-- Разрешаем авторизованным пользователям CRUD-операции.
GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.media_entries TO authenticated;

-- Политика чтения собственных записей.
CREATE POLICY "media_entries select own"
ON public.media_entries
FOR SELECT
TO authenticated
USING (
  (SELECT auth.uid()) IS NOT NULL
  AND (SELECT auth.uid()) = owner_id
);

-- Политика добавления собственных записей.
CREATE POLICY "media_entries insert own"
ON public.media_entries
FOR INSERT
TO authenticated
WITH CHECK (
  (SELECT auth.uid()) IS NOT NULL
  AND (SELECT auth.uid()) = owner_id
);

-- Политика изменения собственных записей.
CREATE POLICY "media_entries update own"
ON public.media_entries
FOR UPDATE
TO authenticated
USING (
  (SELECT auth.uid()) IS NOT NULL
  AND (SELECT auth.uid()) = owner_id
)
WITH CHECK (
  (SELECT auth.uid()) IS NOT NULL
  AND (SELECT auth.uid()) = owner_id
);

-- Политика удаления собственных записей.
CREATE POLICY "media_entries delete own"
ON public.media_entries
FOR DELETE
TO authenticated
USING (
  (SELECT auth.uid()) IS NOT NULL
  AND (SELECT auth.uid()) = owner_id
);
