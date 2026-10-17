-- Masque les produits de la plateforme dont la photo vient de l'ancien site mort
-- (B30, B22 : aucune photo libre disponible). Ils reviennent en ligne des qu'un
-- administrateur leur donne une vraie photo et les republie.
update public.products set status = 'hidden', updated_at = now()
 where seller_id is null and status = 'active' and image_url like 'https://resellparadise.fr/%';
