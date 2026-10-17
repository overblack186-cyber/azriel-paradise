-- AZRIEL PARADISE — mise a jour : messagerie, support, badge vendeur certifie.

-- A executer UNE fois dans Supabase > SQL Editor (rejouable sans perte).

alter table public.profiles add column if not exists shop_verified boolean not null default false;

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

alter table public.conversations enable row level security;

alter table public.messages enable row level security;

revoke all on public.conversations, public.messages from anon, authenticated;

revoke all on all sequences in schema public from anon, authenticated;

