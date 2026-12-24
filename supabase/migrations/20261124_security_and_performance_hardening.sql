-- ==============================================================================
-- Migration de Sécurité et d'Optimisation des Performances (PostgreSQL / Supabase)
-- Fichier : supabase/migrations/20261124_security_and_performance_hardening.sql
-- ------------------------------------------------------------------------------
-- Conséquences :
-- 1. Ajoute des index sur les colonnes fréquemment filtrées et les clés étrangères
--    (catégorie des produits, statut des signalements, produit du panier).
-- 2. Empêche la suppression et la modification frauduleuse des journaux d'audit (admin_logs),
--    tout en autorisant le maintien de l'intégrité référentielle (ON DELETE SET NULL).
-- 3. Réaffirme le verrouillage strict des accès publics directs (anon / authenticated)
--    sur l'ensemble des tables et séquences du schéma public.
-- Script 100 % idempotent (peut être rejoué sans perte de données).
-- ==============================================================================

-- 1. Index de performance et de contrainte d'intégrité
create index if not exists products_category_idx on public.products (category);
create index if not exists cart_items_product_idx on public.cart_items (product_id);
create index if not exists reports_status_idx on public.reports (status, created_at desc);
create index if not exists reports_user_idx on public.reports (user_id);

-- 2. Protection d'inviolabilité sur le journal d'audit (admin_logs)
create or replace function public.protect_admin_logs()
returns trigger
language plpgsql
security definer
set search_path = public
as $func$
begin
  if tg_op = 'DELETE' then
    raise exception 'Les journaux d audit (admin_logs) sont immuables et ne peuvent etre supprimes.';
  end if;

  if tg_op = 'UPDATE' then
    -- Autoriser uniquement le maintien de l'intégrité référentielle (admin_id passant à NULL)
    if old.id = new.id
       and old.action = new.action
       and old.created_at = new.created_at
       and (old.details is not distinct from new.details)
       and (old.ip is not distinct from new.ip)
       and (old.target_type is not distinct from new.target_type)
       and (old.target_id is not distinct from new.target_id)
       and (new.admin_id is null or new.admin_id = old.admin_id) then
      return new;
    end if;

    raise exception 'Les journaux d audit (admin_logs) sont immuables et ne peuvent etre modifies.';
  end if;

  return new;
end;
$func$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_protect_admin_logs'
  ) then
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
