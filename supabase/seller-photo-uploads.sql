-- Lets signed-in sellers upload photos for "Sell your car".
--
-- Until now only admins could write to the vehicle-images bucket, so a normal
-- seller got "your account doesn't have permission to upload photos".
-- Photos are stored under <user id>/<random>.<ext>, so each seller may only
-- add, replace or remove files inside their own folder.
-- Run once in the Supabase SQL Editor.

create policy "Sellers upload own vehicle images"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'vehicle-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Sellers update own vehicle images"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'vehicle-images'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'vehicle-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Sellers delete own vehicle images"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'vehicle-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);
