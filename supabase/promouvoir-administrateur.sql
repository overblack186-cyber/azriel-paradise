-- ============================================================================
-- Donner le role ADMINISTRATEUR a un compte existant.
-- 1. Creez d'abord le compte normalement sur le site (bouton Connexion >
--    Creer un compte), avec l'identifiant voulu (ex. Ismo), puis confirmez l'e-mail.
-- 2. Dans Supabase : SQL Editor > New query, collez ce script, remplacez
--    'Ismo' si besoin, puis Run. Recommencez avec 'Evane'.
-- Seule une personne connectee a votre tableau de bord Supabase peut faire
-- cela : aucune page du site ne permet de devenir administrateur.
-- ============================================================================
update public.profiles
   set role = 'admin', seller_status = 'none', status = 'active', status_reason = null, updated_at = now()
 where lower(username) = lower('Ismo')
returning username, email, role;
