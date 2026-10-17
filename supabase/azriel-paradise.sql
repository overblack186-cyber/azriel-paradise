-- AZRIEL PARADISE — script complet a executer dans Supabase > SQL Editor > New query > Run.
-- Fichier genere par backend/scripts/build-sql.js (npm run build:sql). Rejouable sans perte.
-- ============================================================================
-- Azriel Paradise — schema PostgreSQL (Supabase)
-- ----------------------------------------------------------------------------
-- Comptes : l'identite (e-mail + mot de passe hache) est geree par Supabase
-- Auth (table auth.users). La table public.profiles porte tout le reste
-- (identifiant, role, statut, boutique...), liee 1-1 a auth.users.
--
-- Securite : RLS est active sur TOUTES les tables, sans aucune politique pour
-- les roles "anon" et "authenticated" : le navigateur ne peut jamais lire ni
-- ecrire la base directement. Seul le backend (fonction Netlify), connecte
-- avec le role proprietaire, y accede et applique les controles.
-- Script idempotent : peut etre rejoue sans perte de donnees.
-- ============================================================================

create table if not exists public.profiles (
  id                    uuid primary key references auth.users(id) on delete cascade,
  username              text not null check (username ~ '^[A-Za-z0-9_.-]{3,30}$'),
  email                 text,
  phone                 text,
  first_name            text,
  last_name             text,
  name                  text,
  avatar_url            text,
  role                  text not null default 'buyer' check (role in ('buyer','seller','admin')),
  status                text not null default 'active' check (status in ('active','suspended','banned')),
  status_reason         text,
  suspended_until       timestamptz,
  seller_status         text not null default 'none' check (seller_status in ('none','pending','approved','rejected','revoked')),
  shop_name             text,
  shop_description      text,
  shop_phone            text,
  shop_email            text,
  shop_logo_url         text,
  shop_closed           boolean not null default false,
  shop_preparation_days integer check (shop_preparation_days between 0 and 60),
  preferred_delivery    text,
  failed_logins         integer not null default 0,
  locked_until          timestamptz,
  last_login_at         timestamptz,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create unique index if not exists profiles_username_key on public.profiles (lower(username));
create unique index if not exists profiles_email_key on public.profiles (lower(email)) where email is not null;
create index if not exists profiles_role_idx on public.profiles (role);
-- Badge « vendeur certifié » : attribué ou retiré uniquement par un administrateur.
alter table public.profiles add column if not exists shop_verified boolean not null default false;

create table if not exists public.user_preferences (
  user_id               uuid primary key references public.profiles(id) on delete cascade,
  theme                 text not null default 'dark' check (theme in ('dark','light','system')),
  accent                text not null default 'ocean',
  text_size             text not null default 'normal',
  high_contrast         boolean not null default false,
  reduce_motion         text not null default 'system',
  nav_labels            boolean not null default true,
  date_format           text not null default 'short',
  timezone              text not null default 'Africa/Abidjan',
  notif_orders          boolean not null default true,
  notif_seller          boolean not null default true,
  notif_favorites       boolean not null default true,
  notif_promos          boolean not null default false,
  marketing_consent_at  timestamptz,
  personalization       boolean not null default true,
  updated_at            timestamptz not null default now()
);

create table if not exists public.categories (
  id        integer generated always as identity primary key,
  slug      text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  name      text not null,
  position  integer not null default 0,
  active    boolean not null default true
);

create table if not exists public.products (
  id          integer generated always as identity primary key,
  title       text not null unique,
  category    text not null references public.categories(slug) on update cascade,
  subcategory text not null default 'ordinary' check (subcategory in ('ordinary','phone','computer','restricted')),
  brand       text,
  vendor      text not null default 'Asriel Paradise',
  price       integer not null check (price > 0),
  old_price   integer check (old_price > 0),
  is_promo    boolean not null default false,
  stock       integer not null default 0 check (stock >= 0),
  status      text not null default 'active' check (status in ('active','hidden','blocked','removed')),
  description text,
  image_url   text,
  weight      double precision not null default 0,
  length      double precision not null default 0,
  width       double precision not null default 0,
  height      double precision not null default 0,
  seller_id   uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists products_seller_idx on public.products (seller_id);
create index if not exists products_status_idx on public.products (status);

create table if not exists public.product_images (
  id           integer generated always as identity primary key,
  product_id   integer not null references public.products(id) on delete cascade,
  url          text not null,
  storage_path text,
  position     integer not null default 0,
  created_at   timestamptz not null default now()
);
create index if not exists product_images_product_idx on public.product_images (product_id);

create table if not exists public.favorites (
  id            integer generated always as identity primary key,
  user_id       uuid not null references public.profiles(id) on delete cascade,
  product_id    integer not null references public.products(id) on delete cascade,
  created_at    timestamptz not null default now(),
  unique (user_id, product_id)
);

create table if not exists public.cart_items (
  user_id     uuid not null references public.profiles(id) on delete cascade,
  product_id  integer not null references public.products(id) on delete cascade,
  quantity    integer not null check (quantity between 1 and 99),
  added_at    timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table if not exists public.orders (
  id               integer generated always as identity primary key,
  reference        text not null unique,
  user_id          uuid references public.profiles(id) on delete set null,
  status           text not null default 'pending_payment'
                   check (status in ('pending_payment','paid','processing','shipped','delivered','cancelled')),
  payment_status   text not null default 'unpaid' check (payment_status in ('unpaid','pending','paid','failed','refunded')),
  payment_method   text not null default 'wave',
  delivery_mode    text not null,
  subtotal         integer not null check (subtotal >= 0),
  shipping_fee     integer not null check (shipping_fee >= 0),
  total            integer not null check (total >= 0),
  currency         text not null default 'XOF',
  customer_name    text not null,
  customer_phone   text not null,
  delivery_address text,
  notes            text,
  idempotency_key  text,
  paid_at          timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (user_id, idempotency_key)
);
create index if not exists orders_user_idx on public.orders (user_id);
create index if not exists orders_status_idx on public.orders (status);

create table if not exists public.order_items (
  id           integer generated always as identity primary key,
  order_id     integer not null references public.orders(id) on delete cascade,
  product_id   integer references public.products(id) on delete set null,
  seller_id    uuid references public.profiles(id) on delete set null,
  title        text not null,
  image_url    text,
  unit_price   integer not null check (unit_price >= 0),
  quantity     integer not null check (quantity > 0),
  subcategory  text
);
create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists order_items_seller_idx on public.order_items (seller_id);

create table if not exists public.order_status_history (
  id           integer generated always as identity primary key,
  order_id     integer not null references public.orders(id) on delete cascade,
  from_status  text,
  to_status    text not null,
  changed_by   uuid references public.profiles(id) on delete set null,
  source       text not null default 'system',
  note         text,
  created_at   timestamptz not null default now()
);
create index if not exists order_history_order_idx on public.order_status_history (order_id);

create table if not exists public.payments (
  id            integer generated always as identity primary key,
  order_id      integer not null references public.orders(id) on delete cascade,
  provider      text not null,
  provider_ref  text unique,
  amount        integer not null,
  currency      text not null default 'XOF',
  status        text not null default 'pending' check (status in ('pending','succeeded','failed','cancelled')),
  checkout_url  text,
  confirmed_by  uuid references public.profiles(id) on delete set null,
  last_event    text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists payments_order_idx on public.payments (order_id);

create table if not exists public.admin_logs (
  id           integer generated always as identity primary key,
  admin_id     uuid references public.profiles(id) on delete set null,
  action       text not null,
  target_type  text,
  target_id    text,
  details      jsonb,
  ip           text,
  created_at   timestamptz not null default now()
);
create index if not exists admin_logs_created_idx on public.admin_logs (created_at);

create table if not exists public.notifications (
  id          integer generated always as identity primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  type        text not null,
  title       text not null,
  body        text,
  link        text,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, id);

create table if not exists public.addresses (
  id          integer generated always as identity primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  label       text not null,
  recipient   text not null,
  phone       text not null,
  line        text not null,
  city        text not null,
  is_default  boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists addresses_user_idx on public.addresses (user_id);

create table if not exists public.reports (
  id          integer generated always as identity primary key,
  user_id     uuid references public.profiles(id) on delete set null,
  category    text not null check (category in ('bug','order','payment','account','seller','other')),
  message     text not null,
  page        text,
  status      text not null default 'open' check (status in ('open','resolved')),
  admin_note  text,
  created_at  timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists public.login_events (
  id          integer generated always as identity primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  success     boolean not null,
  reason      text,
  ip          text,
  user_agent  text,
  created_at  timestamptz not null default now()
);
create index if not exists login_events_user_idx on public.login_events (user_id, id);

create table if not exists public.search_history (
  id            integer generated always as identity primary key,
  user_id       uuid references public.profiles(id) on delete cascade,
  session_id    text,
  query         text not null,
  corrected_to  text,
  results_count integer not null default 0,
  created_at    timestamptz not null default now()
);
create index if not exists search_history_user_idx on public.search_history (user_id);

create table if not exists public.viewed_products (
  id            integer generated always as identity primary key,
  user_id       uuid references public.profiles(id) on delete cascade,
  session_id    text,
  product_title text not null,
  viewed_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------- Messagerie
-- kind = 'shop'    : un acheteur (buyer_id) et un vendeur (seller_id), une conversation par couple.
-- kind = 'support' : un utilisateur (buyer_id) et l'equipe Azriel Paradise (tous les
--                    administrateurs), une conversation par utilisateur ; seller_id est vide.
-- Seuls les participants (et les administrateurs, pour la moderation) y accedent :
-- verifie par le backend sur chaque requete.
create table if not exists public.conversations (
  id               integer generated always as identity primary key,
  kind             text not null default 'shop' check (kind in ('shop','support')),
  buyer_id         uuid not null references public.profiles(id) on delete cascade,
  seller_id        uuid references public.profiles(id) on delete cascade,
  product_id       integer references public.products(id) on delete set null,
  buyer_read_at    timestamptz not null default now(),
  seller_read_at   timestamptz,
  last_message_at  timestamptz not null default now(),
  created_at       timestamptz not null default now(),
  check ((kind = 'shop' and seller_id is not null and buyer_id <> seller_id) or (kind = 'support' and seller_id is null))
);
create unique index if not exists conversations_shop_key on public.conversations (buyer_id, seller_id) where kind = 'shop';
create unique index if not exists conversations_support_key on public.conversations (buyer_id) where kind = 'support';
create index if not exists conversations_seller_idx on public.conversations (seller_id, last_message_at desc);
create index if not exists conversations_buyer_idx on public.conversations (buyer_id, last_message_at desc);

create table if not exists public.messages (
  id               integer generated always as identity primary key,
  conversation_id  integer not null references public.conversations(id) on delete cascade,
  sender_id        uuid not null references public.profiles(id) on delete cascade,
  body             text not null check (char_length(body) between 1 and 2000),
  created_at       timestamptz not null default now()
);
create index if not exists messages_conversation_idx on public.messages (conversation_id, id);

-- ---------------------------------------------------------------- RLS
do $$
declare t text;
begin
  foreach t in array array['profiles','user_preferences','categories','products','product_images','favorites',
    'cart_items','orders','order_items','order_status_history','payments','admin_logs','notifications',
    'addresses','reports','login_events','search_history','viewed_products','conversations','messages']
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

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

-- ---------------------------------------------------------------- Catalogue de base
do $seed$
begin
  insert into public.categories (slug, name, position) values ('sneakers', 'Sneakers & Baskets', 1) on conflict (slug) do nothing;
  insert into public.categories (slug, name, position) values ('montres-bijoux', 'Montres & Bijoux', 2) on conflict (slug) do nothing;
  insert into public.categories (slug, name, position) values ('iphone-apple', 'iPhone & Apple', 3) on conflict (slug) do nothing;
  insert into public.categories (slug, name, position) values ('samsung', 'Samsung', 4) on conflict (slug) do nothing;
  if not exists (select 1 from public.products) then
    insert into public.products (title, category, subcategory, brand, price, stock, description, image_url, weight, length, width, height, status)
      values ('B30 – Vendor', 'sneakers', 'ordinary', 'Générique', 7990, 10, 'Sneakers B30 – Design streetwear premium, cuir synthétique haute qualité, semelle amortissante épaisse, look futuriste inspiré des plus grandes marques. Parfait pour un usage quotidien ou revente. Tailles 40-45 disponibles.', 'https://resellparadise.fr/wp-content/uploads/2025/10/B30-blanche-1024x1024.png', 1, 33, 22, 12, 'active');
    insert into public.products (title, category, subcategory, brand, price, stock, description, image_url, weight, length, width, height, status)
      values ('B22 – Vendor', 'sneakers', 'ordinary', 'Générique', 7990, 10, 'Baskets B22 – Mesh respirant ultra-léger, semelle en caoutchouc antidérapante, design moderne bleu/gris, confort exceptionnel. Idéal pour le sport ou le style casual.', 'https://resellparadise.fr/wp-content/uploads/2025/10/B22-bleu-1024x1024.png', 1, 33, 22, 12, 'active');
    insert into public.products (title, category, subcategory, brand, price, stock, description, image_url, weight, length, width, height, status)
      values ('Rolex – Vendor', 'montres-bijoux', 'restricted', 'Rolex', 29990, 10, 'Montre Rolex réplique premium – Boîtier acier inoxydable 316L, verre saphir anti-rayures, mouvement automatique japonais précis, étanchéité 100m, bracelet ajustable. Look luxe discret et élégant.', 'https://resellparadise.fr/wp-content/uploads/2025/10/rolex-1024x1024.png', 0.15, 10, 10, 5, 'hidden');
    insert into public.products (title, category, subcategory, brand, price, stock, description, image_url, weight, length, width, height, status)
      values ('Bracelet LV – Vendor', 'montres-bijoux', 'ordinary', 'Louis Vuitton', 4990, 10, 'Bracelet style Louis Vuitton – Cuir véritable de qualité, logo gravé métallique, fermoir robuste en acier, finition premium. Taille ajustable 18-22 cm.', 'https://resellparadise.fr/wp-content/uploads/2025/10/bracelet-LV-1024x1024.png', 0.05, 20, 5, 5, 'hidden');
    insert into public.products (title, category, subcategory, brand, price, stock, description, image_url, weight, length, width, height, status)
      values ('MacBook Pro M4 – Vendor', 'iphone-apple', 'computer', 'Apple', 39990, 10, 'MacBook Pro 14" M4 – Écran Liquid Retina XDR 3024×1964, puce Apple M4 (10 cœurs CPU / 10 cœurs GPU), 16 Go RAM unifiée, 512 Go SSD ultra-rapide, autonomie jusqu’à 22 heures, caméra 12 Mpx Center Stage, système audio 6 haut-parleurs Spatial Audio, Thunderbolt 5, Wi-Fi 6E, Touch ID.', 'https://resellparadise.fr/wp-content/uploads/2025/08/10105_shopify_image_9F410D90-2A18-44B5-ADFC-4A4B8E5166C8-1024x1024.png', 1.55, 31.26, 22.12, 1.55, 'active');
    insert into public.products (title, category, subcategory, brand, price, stock, description, image_url, weight, length, width, height, status)
      values ('iPhone 16 Pro Max – Vendor', 'iphone-apple', 'phone', 'Apple', 23990, 10, 'iPhone 16 Pro Max 6.9" – Super Retina XDR OLED, puce A18 Pro, triple caméra 48 Mpx Fusion + ultra grand-angle + téléobjectif 5x optique, bouton Capture, Ceramic Shield, IP68, Face ID, USB-C, autonomie jusqu’à 33 heures vidéo, couleurs titane (Noir, Blanc, Naturel, Desert).', 'https://resellparadise.fr/wp-content/uploads/2025/08/10104_shopify_image_y8uo7.png', 0.227, 16.3, 7.76, 0.83, 'active');
    insert into public.products (title, category, subcategory, brand, price, stock, description, image_url, weight, length, width, height, status)
      values ('iPhone 16 Pro – Vendor', 'iphone-apple', 'phone', 'Apple', 19990, 10, 'iPhone 16 Pro 6.3" – Super Retina XDR, puce A18 Pro, triple caméra 48 Mpx, bouton Action + Capture, cadre titane, IP68, autonomie exceptionnelle, design premium.', 'https://resellparadise.fr/wp-content/uploads/2025/08/10060_shopify_image_738431C1-19C1-4689-838B-39D3CA00BB86-1024x1024.png', 0.199, 14.96, 7.15, 0.83, 'active');
    insert into public.products (title, category, subcategory, brand, price, stock, description, image_url, weight, length, width, height, status)
      values ('iPhone 16 – Vendor', 'iphone-apple', 'phone', 'Apple', 17990, 10, 'iPhone 16 6.1" – Super Retina XDR, puce A18, double caméra 48 Mpx Fusion, bouton Capture, Ceramic Shield, IP68, couleurs vibrantes, USB-C.', 'https://resellparadise.fr/wp-content/uploads/2025/08/10030_shopify_image_iphone16-1024x1024.png', 0.17, 14.76, 7.16, 0.78, 'active');
    insert into public.products (title, category, subcategory, brand, price, stock, description, image_url, weight, length, width, height, status)
      values ('iPhone 15 Pro Max – Vendor', 'iphone-apple', 'phone', 'Apple', 18990, 10, 'iPhone 15 Pro Max 6.7" – Super Retina XDR, puce A17 Pro, triple caméra 48 Mpx, titane, bouton Action, USB-C, longue autonomie.', 'https://resellparadise.fr/wp-content/uploads/2025/08/10005_shopify_image_j.png', 0.221, 15.99, 7.67, 0.83, 'active');
    insert into public.products (title, category, subcategory, brand, price, stock, description, image_url, weight, length, width, height, status)
      values ('iPhone 15 – Vendor', 'iphone-apple', 'phone', 'Apple', 15990, 10, 'iPhone 15 6.1" – Super Retina XDR, puce A16 Bionic, double caméra 48 Mpx, Dynamic Island, USB-C, design élégant.', 'https://resellparadise.fr/wp-content/uploads/2025/08/9998_shopify_image_y.png', 0.171, 14.76, 7.16, 0.78, 'active');
    insert into public.products (title, category, subcategory, brand, price, stock, description, image_url, weight, length, width, height, status)
      values ('iPhone 15 Pro – Vendor', 'iphone-apple', 'phone', 'Apple', 17990, 10, 'iPhone 15 Pro 6.1" – Super Retina XDR, puce A17 Pro, triple caméra 48 Mpx, titane, bouton Action, performances gaming.', 'https://resellparadise.fr/wp-content/uploads/2025/08/iphone-15-pro-noir-1024x1024.png', 0.187, 14.66, 7.06, 0.83, 'active');
    insert into public.products (title, category, subcategory, brand, price, stock, description, image_url, weight, length, width, height, status)
      values ('AirPods Pro – Vendor', 'iphone-apple', 'restricted', 'Apple', 4990, 10, 'AirPods Pro 2 – Réduction active du bruit 2x plus efficace, mode Transparence adaptative, Audio spatial personnalisé, puce H2, 6h autonomie avec ANC (30h avec boîtier), recharge MagSafe/USB-C, résistance à la transpiration IP54.', 'https://resellparadise.fr/wp-content/uploads/2025/08/9993_shopify_image_Air.png', 0.061, 6.06, 4.52, 2.17, 'active');
    insert into public.products (title, category, subcategory, brand, price, stock, description, image_url, weight, length, width, height, status)
      values ('AirPods Max – Vendor', 'iphone-apple', 'restricted', 'Apple', 9990, 10, 'AirPods Max – Casque premium, réduction active du bruit, Audio spatial, puce H1 double, 20h autonomie, design aluminium anodisé, coussinets mémoire de forme, commande numérique couronne digitale.', 'https://resellparadise.fr/wp-content/uploads/2025/08/9992_shopify_image_p_9f171fc5-a085-4aea-af9f-47af2da51174.png', 0.385, 18.73, 16.86, 8.34, 'active');
    insert into public.products (title, category, subcategory, brand, price, stock, description, image_url, weight, length, width, height, status)
      values ('iPad Pro – Vendor', 'iphone-apple', 'computer', 'Apple', 11990, 10, 'iPad Pro 11" ou 13" – Écran Ultra Retina XDR Tandem OLED, puce M4, stockage jusqu’à 2 To, caméra 12 Mpx ultra grand-angle, Wi-Fi 6E, Thunderbolt/USB 4, compatible Apple Pencil Pro et Magic Keyboard.', 'https://resellparadise.fr/wp-content/uploads/2025/10/ipad-noir-1024x1024.png', 0.68, 28.06, 21.49, 0.64, 'active');
    insert into public.products (title, category, subcategory, brand, price, stock, description, image_url, weight, length, width, height, status)
      values ('Galaxy Book4 – Vendor', 'samsung', 'computer', 'Samsung', 24990, 10, 'Samsung Galaxy Book4 – Ordinateur portable fin et léger, écran lumineux, autonomie journée complète.', null, 0, 0, 0, 0, 'active');
    insert into public.product_images (product_id, url, position)
      select id, image_url, 0 from public.products where image_url is not null;
  end if;
end $seed$;
