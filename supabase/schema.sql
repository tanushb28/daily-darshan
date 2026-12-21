-- Run once in the Supabase SQL Editor.
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null,
  invite_code text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)
);
create table public.friendships (
  user_a uuid not null references public.profiles on delete cascade,
  user_b uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_a, user_b),
  check (user_a < user_b)
);
-- The primary key allows one result per player, game and day.
create table public.submissions (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  game_id text not null,
  puzzle_date date not null,
  points int not null,
  label text not null,
  raw_text text not null,
  submitted_at timestamptz not null default now(),
  primary key (user_id, game_id, puzzle_date)
);

create function public.new_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1), 'Player'));
  return new;
end $$;
create trigger on_signup after insert on auth.users for each row execute function public.new_profile();
-- anyone who signed in before this script ran
insert into public.profiles (id, display_name)
select id, coalesce(raw_user_meta_data->>'full_name', split_part(email, '@', 1), 'Player') from auth.users;

create function public.is_friend(other uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.friendships
    where user_a = least(auth.uid(), other) and user_b = greatest(auth.uid(), other));
$$;

create function public.add_friend(code text) returns text language plpgsql security definer set search_path = '' as $$
declare other public.profiles;
begin
  select * into other from public.profiles where invite_code = code;
  if auth.uid() is null or other.id is null then raise exception 'That invite code doesn’t exist.'; end if;
  if other.id = auth.uid() then raise exception 'That’s your own invite link.'; end if;
  insert into public.friendships (user_a, user_b)
  values (least(auth.uid(), other.id), greatest(auth.uid(), other.id)) on conflict do nothing;
  return other.display_name;
end $$;

alter table public.profiles enable row level security;
alter table public.friendships enable row level security;
alter table public.submissions enable row level security;
create policy "me and friends" on public.profiles for select to authenticated using (id = auth.uid() or public.is_friend(id));
create policy "my friendships" on public.friendships for select to authenticated using (auth.uid() in (user_a, user_b));
create policy "read me and friends" on public.submissions for select to authenticated using (user_id = auth.uid() or public.is_friend(user_id));
create policy "add my own" on public.submissions for insert to authenticated
  with check (user_id = auth.uid() and puzzle_date <= (now() at time zone 'Asia/Kolkata')::date);

grant select on public.profiles, public.friendships to authenticated;
grant select, insert on public.submissions to authenticated;
revoke execute on function public.add_friend(text) from public, anon;
grant execute on function public.add_friend(text) to authenticated;
