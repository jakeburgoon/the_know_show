-- Run in the TESTING Supabase project first. No public bucket or client upload policies.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('know-show-trivia-images','know-show-trivia-images',false,900000,array['image/webp'])
on conflict (id) do update set public=false,file_size_limit=900000,allowed_mime_types=array['image/webp'];
