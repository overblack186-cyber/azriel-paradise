-- Remplace les photos mortes (ancien site resellparadise.fr) par de vraies photos
-- carrees 800x800, hebergees sur le site (frontend/img/products). Rejouable.
-- Photos : Wikimedia Commons, licences libres (voir la page « Crédits photos »).
with photos(title, url) as (values
  ('MacBook Pro M4 – Vendor',    'https://azriel-paradise.netlify.app/img/products/macbook-pro-m4.jpg'),
  ('iPhone 16 Pro Max – Vendor', 'https://azriel-paradise.netlify.app/img/products/iphone-16-pro-max.jpg'),
  ('iPhone 16 Pro – Vendor',     'https://azriel-paradise.netlify.app/img/products/iphone-16-pro.jpg'),
  ('iPhone 16 – Vendor',         'https://azriel-paradise.netlify.app/img/products/iphone-16.jpg'),
  ('iPhone 15 Pro Max – Vendor', 'https://azriel-paradise.netlify.app/img/products/iphone-15-pro-max.jpg'),
  ('iPhone 15 – Vendor',         'https://azriel-paradise.netlify.app/img/products/iphone-15.jpg'),
  ('iPhone 15 Pro – Vendor',     'https://azriel-paradise.netlify.app/img/products/iphone-15-pro.jpg'),
  ('AirPods Pro – Vendor',       'https://azriel-paradise.netlify.app/img/products/airpods-pro.jpg'),
  ('AirPods Max – Vendor',       'https://azriel-paradise.netlify.app/img/products/airpods-max.jpg'),
  ('iPad Pro – Vendor',          'https://azriel-paradise.netlify.app/img/products/ipad-pro.jpg'),
  ('Galaxy Book4 – Vendor',      'https://azriel-paradise.netlify.app/img/products/galaxy-book4.jpg')
), upd as (
  update public.products p set image_url = photos.url, updated_at = now()
    from photos where p.title = photos.title and p.seller_id is null
  returning p.id, p.image_url
), del as (
  delete from public.product_images i using upd where i.product_id = upd.id
)
insert into public.product_images (product_id, url, position) select id, image_url, 0 from upd;
