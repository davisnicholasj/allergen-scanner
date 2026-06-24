-- Allergens table with Row Level Security
-- Each user can only access their own allergens

create table if not exists allergens (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  created_at timestamptz default now()
);

-- Enable Row Level Security
alter table allergens enable row level security;

-- Policy: users can only read/insert/update/delete their own allergens
create policy "Users can manage their own allergens"
  on allergens
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Index for faster queries by user
create index if not exists allergens_user_id_idx on allergens (user_id);
