-- Chạy một lần trong Supabase SQL Editor. Máy chủ giữ số phiên bản x.y.z và tự tăng khi mã băm của trang đổi.
-- Quy tắc: z + 1; nếu z > 10 thì z về 0 và y + 1.
create table if not exists public.site_version_state (
  id int primary key default 1 check (id = 1),
  major int not null default 1,
  minor int not null default 3,
  patch int not null default 4,
  hash text,
  changed_at timestamptz not null default now()
);
-- hash khởi tạo giả để lần mở web đầu tiên (bản mã nguồn mới) tự tăng 1.3.4 -> 1.3.5
insert into public.site_version_state (id, hash) values (1, 'khoi-tao') on conflict do nothing;
alter table public.site_version_state enable row level security;
revoke all on public.site_version_state from anon, authenticated;

drop function if exists public.site_version_sync(text);
create function public.site_version_sync(p_hash text)
returns json language plpgsql security definer set search_path = public as $$
declare v public.site_version_state; bumped boolean := false;
begin
  if auth.uid() is null then raise exception 'Chưa đăng nhập'; end if;
  select * into v from public.site_version_state where id = 1 for update;
  if p_hash is not null and p_hash <> '' and v.hash is distinct from p_hash then
    if v.hash is not null then                       -- lần đầu chỉ ghi mốc, không tăng
      v.patch := v.patch + 1;
      if v.patch > 10 then v.patch := 0; v.minor := v.minor + 1; end if;
      bumped := true;
    end if;
    update public.site_version_state
      set major = v.major, minor = v.minor, patch = v.patch, hash = p_hash, changed_at = now() where id = 1
      returning * into v;
  end if;
  return json_build_object('version', v.major || '.' || v.minor || '.' || v.patch,
                           'hash', v.hash, 'changed_at', v.changed_at, 'bumped', bumped);
end $$;
revoke all on function public.site_version_sync(text) from public, anon;
grant execute on function public.site_version_sync(text) to authenticated;
