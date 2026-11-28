-- ════════════════════════════════════════════════════════════════════
-- Brevet Booster · Étape 2 : verrouillage de la base
--
-- À lancer UNIQUEMENT au moment où le nouveau site passe en ligne :
-- après ce script, l'ancien site ne peut plus se connecter.
--
-- • Plus aucun accès sans être connecté.
-- • Un élève ne voit et ne modifie que SES données.
-- • Seul l'administrateur gère le contenu, les élèves et les profs.
-- • Les mots de passe en clair sont effacés définitivement.
-- ════════════════════════════════════════════════════════════════════

-- 1. Supprimer toutes les anciennes règles « tout le monde peut tout faire »
do $$
declare r record;
begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- 2. Les visiteurs non connectés n'ont plus accès à rien
revoke all on all tables in schema public from anon;

-- 3. Contenu pédagogique : lisible par les personnes connectées, modifiable par l'admin
do $$
declare t text;
begin
  foreach t in array array['sections','chapters','videos','flashcards','quiz_questions','settings','profs','assignments'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "lecture connectée" on public.%I for select to authenticated using (true)', t);
    execute format('create policy "gestion admin" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- 4. Données de suivi : chaque élève ne voit que les siennes (l'admin voit tout)
do $$
declare t text;
begin
  foreach t in array array['video_progress','chapter_progress','student_streaks','student_xp','xp_history','game_records',
                           'pdf_clicks','time_tracking','flashcard_mastery','quiz_results','submissions','assignment_students'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "ses propres données" on public.%I for all to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin())', t);
  end loop;
end $$;

-- 5. Table des utilisateurs : chacun voit sa fiche, l'admin gère tout
alter table public.users enable row level security;
create policy "voir sa fiche" on public.users for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "gestion admin" on public.users for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- 6. Effacer définitivement les mots de passe en clair
alter table public.users drop column if exists password;

-- Contrôle : règles en place
select tablename, policyname, cmd from pg_policies where schemaname = 'public' order by 1, 2;
