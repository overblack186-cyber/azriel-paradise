-- ==============================================================================
-- Migration de Sécurité et d'Optimisation des Performances (PostgreSQL / Supabase)
-- Fichier : supabase/migrations/20261124_security_and_performance_hardening.sql
-- ------------------------------------------------------------------------------
-- Conséquences :
-- 1. Ajoute des index sur les colonnes fréquemment filtrées et les clés étrangères
--    (catégorie des produits, statut des signalements, produit du panier).
-- 2. Empêche la modification ou suppression des journaux d'audit (admin_logs),
--    garantissant l'intégrité de l'historique d'administration en cas d'incident.
-- 3. Réaffirme le verrouillage strict des accès publics directs (anon / authenticated)
--    sur l'ensemble des tables et séquences.
-- Script 100 % idempotent (peut être rejoué sans perte de données).
-- ==============================================================================

-- 1. Index de performance et de contrainte d'intégrité
create index if not exists products_category_idx on public.products (category);
create index if not exists cart_items_product_idx on public.cart_items (product_id);
create index if not exists reports_status_idx on public.reports (status, created_at desc);
create index if not exists reports_user_idx on public.reports (user_id);

-- 2. Protection d'inviolabilité sur le journal d'audit (admin_logs)
-- Empêche la suppression et la modification des logs d'administration par règle de sécurité
do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_protect_admin_logs'
  ) then
    create or replace function public.protect_admin_logs()
    returns trigger
    language plpgsql
    security definer
    set search_path = public
    as $func$
    begin
      raise exception 'Les journaux d audit (admin_logs) sont immuables et ne peuvent etre modifies ou supprimes.';
    end;
    $func$;

    create trigger trg_protect_admin_logs
    before update or delete on public.admin_logs
    for each row execute function public.protect_admin_logs();
  end if;
end $$;

-- 3. Réaffirmation des restrictions d'accès direct navigateur
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated;

alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
