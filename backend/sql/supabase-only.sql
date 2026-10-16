-- ---------------------------------------------------------------------------
-- Partie specifique a Supabase (absente de la base de test embarquee).
-- ---------------------------------------------------------------------------

-- Aucun acces direct a la base depuis le navigateur (cle "anon" / utilisateurs) :
-- en plus du RLS sans politique, on retire tous les droits a ces roles.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;

-- Stockage des images (photos produits, avatars, logos) : lecture publique,
-- ecriture UNIQUEMENT par le backend (cle de service), 5 Mo max, formats image.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];
