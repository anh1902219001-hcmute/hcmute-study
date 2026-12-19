-- Chạy một lần trong Supabase > SQL Editor
create table if not exists public.app_secrets (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
alter table public.app_secrets enable row level security;
-- Không tạo policy nào: trình duyệt không đọc/ghi trực tiếp được; chỉ các hàm dưới đây và Edge Function (service role).

create or replace function public.admin_set_secret(k text, v text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'admin') then
    raise exception 'Chỉ quản trị viên';
  end if;
  if coalesce(v,'') = '' then
    delete from app_secrets where key = k;
  else
    insert into app_secrets(key, value, updated_at) values (k, v, now())
    on conflict (key) do update set value = excluded.value, updated_at = now();
  end if;
end $$;

create or replace function public.admin_secret_status(k text)
returns json language plpgsql security definer set search_path = public as $$
declare r app_secrets;
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'admin') then
    raise exception 'Chỉ quản trị viên';
  end if;
  select * into r from app_secrets where key = k;
  if not found then return json_build_object('has_value', false); end if;
  return json_build_object('has_value', true,
    'masked', left(r.value, 7) || '…' || right(r.value, 4), 'updated_at', r.updated_at);
end $$;

revoke all on function public.admin_set_secret(text,text), public.admin_secret_status(text) from public, anon;
grant execute on function public.admin_set_secret(text,text), public.admin_secret_status(text) to authenticated;
