-- Add bio and avatar_url to users table
alter table public.users add column if not exists bio text;
alter table public.users add column if not exists avatar_url text;

-- Storage bucket for avatars
-- Create in Supabase dashboard: Storage > New Bucket > "avatars" (public)
