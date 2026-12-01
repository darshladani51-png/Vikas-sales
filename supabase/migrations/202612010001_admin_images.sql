-- Vikas Sales admin image manager
-- Uses the existing private.is_admin() security-definer function, which checks
-- auth.uid() against an active public.profiles row with role='admin'.
-- Does not create, alter, or add policies to any orders-related table.

alter table public.products
  add column if not exists image_path text;

alter table public.products
  alter column unit set default 'pcs';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images','product-images',true,2097152,array['image/webp','image/jpeg','image/png'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Dealer data is private to active admins; public dealer validation continues
-- through the existing verify_dealer_code RPC and is not changed here.
drop policy if exists "dealers_admin_select" on public.dealers;
create policy "dealers_admin_select" on public.dealers
  for select to authenticated using ((select private.is_admin()));

drop policy if exists "dealers_admin_insert" on public.dealers;
create policy "dealers_admin_insert" on public.dealers
  for insert to authenticated with check ((select private.is_admin()));

drop policy if exists "dealers_admin_update" on public.dealers;
create policy "dealers_admin_update" on public.dealers
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "dealers_admin_delete" on public.dealers;
create policy "dealers_admin_delete" on public.dealers
  for delete to authenticated using ((select private.is_admin()));

-- Public image reads only; authenticated active admins can manage files.
drop policy if exists "product_images_public_read" on storage.objects;
create policy "product_images_public_read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'product-images');

drop policy if exists "product_images_admin_insert" on storage.objects;
create policy "product_images_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and (select private.is_admin()));

drop policy if exists "product_images_admin_update" on storage.objects;
create policy "product_images_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and (select private.is_admin()))
  with check (bucket_id = 'product-images' and (select private.is_admin()));

drop policy if exists "product_images_admin_delete" on storage.objects;
create policy "product_images_admin_delete" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and (select private.is_admin()));

-- Existing public SELECT and private.is_admin() write policies on categories/products
-- are intentionally left untouched.