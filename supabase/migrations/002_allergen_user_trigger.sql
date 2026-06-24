-- Trigger to auto-set user_id from auth.uid() on insert
-- This ensures user_id is always correct regardless of what the client sends

create or replace function public.set_allergen_user_id()
returns trigger as $$
begin
  new.user_id := auth.uid();
  return new;
end;
$$ language plpgsql security definer;

create trigger set_allergen_user_id_trigger
  before insert on public.allergens
  for each row
  execute function public.set_allergen_user_id();
