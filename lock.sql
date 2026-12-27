-- يشتغل في Supabase → SQL Editor بعد نشر دالة api. ما يحذف التقارير ولا التذاكر
create table if not exists public.portal_store (key text primary key, value jsonb, updated_at timestamptz default now());
alter table public.portal_store add column if not exists updated_at timestamptz default now();
alter table public.portal_store alter column updated_at set default now();
create unique index if not exists portal_store_key_uq on public.portal_store (key);

-- قفل الجدول: ما يوصله إلا السيرفر
alter table public.portal_store enable row level security;
do $$ declare p record; begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'portal_store' loop
    execute format('drop policy %I on public.portal_store', p.policyname);
  end loop;
end $$;
revoke all on public.portal_store from anon, authenticated, public;
grant select, insert, update, delete on public.portal_store to service_role;

-- كلمات المرور القديمة كانت مكشوفة، فنلغيها
update public.portal_store
set value = (select coalesce(jsonb_agg(a - 'h' - 'sess'), '[]'::jsonb) from jsonb_array_elements(value) a)
where key = 'hs2_accounts' and jsonb_typeof(value) = 'array';
