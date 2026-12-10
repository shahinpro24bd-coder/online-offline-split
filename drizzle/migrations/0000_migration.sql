create type public.app_role as enum ('admin');
create table public.user_roles (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade not null, role public.app_role not null, unique (user_id, role));
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create table public.site_content (key text primary key, value jsonb not null, updated_at timestamptz not null default now());
grant select on public.site_content to anon, authenticated;
grant insert, update, delete on public.site_content to authenticated;
grant all on public.site_content to service_role;
alter table public.site_content enable row level security;
create policy "Anyone reads content" on public.site_content for select to anon, authenticated using (true);
create policy "Admin inserts content" on public.site_content for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin updates content" on public.site_content for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin deletes content" on public.site_content for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create table public.appointment_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  phone text not null check (char_length(phone) between 3 and 40),
  preferred_date text check (preferred_date is null or char_length(preferred_date) <= 40),
  message text check (message is null or char_length(message) <= 2000),
  page text check (page is null or char_length(page) <= 200),
  status text not null default 'new', notes text, created_at timestamptz not null default now());
grant insert on public.appointment_requests to anon;
grant select, insert, update, delete on public.appointment_requests to authenticated;
grant all on public.appointment_requests to service_role;
alter table public.appointment_requests enable row level security;
create policy "Visitors send requests" on public.appointment_requests for insert to anon with check (status = 'new' and notes is null);
create policy "Signed-in users send requests" on public.appointment_requests for insert to authenticated with check ((status = 'new' and notes is null) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admin reads requests" on public.appointment_requests for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin updates requests" on public.appointment_requests for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin deletes requests" on public.appointment_requests for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create index appointment_requests_created_idx on public.appointment_requests (created_at desc);

create table public.patients (id uuid primary key default gen_random_uuid(), name text not null, phone text, email text, age integer, gender text, address text, health_condition text, weight_kg numeric, height_cm numeric, diet_plan text, notes text, created_at timestamptz not null default now());
create table public.appointments (id uuid primary key default gen_random_uuid(), patient_name text not null, phone text, chamber text, visit_type text not null default 'In-person', appointment_date date, appointment_time text, status text not null default 'scheduled', fee numeric, notes text, created_at timestamptz not null default now());
create table public.invoices (id uuid primary key default gen_random_uuid(), invoice_no text not null, patient_name text not null, description text, amount numeric not null default 0, discount numeric not null default 0, status text not null default 'unpaid', issue_date date not null default current_date, due_date date, paid_date date, notes text, created_at timestamptz not null default now());
grant select, insert, update, delete on public.patients, public.appointments, public.invoices to authenticated;
grant all on public.patients, public.appointments, public.invoices to service_role;
alter table public.patients enable row level security;
alter table public.appointments enable row level security;
alter table public.invoices enable row level security;
create policy "Admin reads patients" on public.patients for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin inserts patients" on public.patients for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin updates patients" on public.patients for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin deletes patients" on public.patients for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin reads appointments" on public.appointments for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin inserts appointments" on public.appointments for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin updates appointments" on public.appointments for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin deletes appointments" on public.appointments for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin reads invoices" on public.invoices for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin inserts invoices" on public.invoices for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin updates invoices" on public.invoices for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin deletes invoices" on public.invoices for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Admin reads site images" on storage.objects for select to authenticated using (bucket_id = 'site-images' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admin uploads site images" on storage.objects for insert to authenticated with check (bucket_id = 'site-images' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admin updates site images" on storage.objects for update to authenticated using (bucket_id = 'site-images' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admin deletes site images" on storage.objects for delete to authenticated using (bucket_id = 'site-images' and (select public.has_role((select auth.uid()), 'admin')));

create table public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  title_en text not null default '', title_bn text not null default '',
  excerpt_en text not null default '', excerpt_bn text not null default '',
  body_en text not null default '', body_bn text not null default '',
  cover_image text, youtube_url text, gallery_images text[] not null default '{}',
  published boolean not null default false, published_at timestamptz not null default now(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
grant select on public.blog_posts to anon, authenticated;
grant insert, update, delete on public.blog_posts to authenticated;
grant all on public.blog_posts to service_role;
alter table public.blog_posts enable row level security;
create policy "Visitors read published posts" on public.blog_posts for select to anon using (published);
create policy "Signed-in read published or admin" on public.blog_posts for select to authenticated using (published or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admin inserts posts" on public.blog_posts for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin updates posts" on public.blog_posts for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin deletes posts" on public.blog_posts for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create index blog_posts_published_idx on public.blog_posts (published, published_at desc);

CREATE TABLE public.website_pictures (
  name text PRIMARY KEY CHECK (name ~ '^[a-zA-Z0-9._-]{1,200}$'),
  content_type text NOT NULL DEFAULT 'application/octet-stream',
  data_base64 text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.website_pictures TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.website_pictures TO authenticated;
GRANT ALL ON public.website_pictures TO service_role;
ALTER TABLE public.website_pictures ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors view published website pictures" ON public.website_pictures
FOR SELECT TO anon, authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.site_content c
    CROSS JOIN LATERAL jsonb_each_text(CASE WHEN jsonb_typeof(c.value) = 'object' THEN c.value ELSE '{}'::jsonb END) AS image(slot, path)
    WHERE c.key = 'images' AND image.path = '/api/public/img/' || website_pictures.name
  )
  OR EXISTS (
    SELECT 1 FROM public.blog_posts p
    WHERE p.published AND (p.cover_image = '/api/public/img/' || website_pictures.name
      OR ('/api/public/img/' || website_pictures.name) = ANY (p.gallery_images))
  )
);
CREATE POLICY "Admin reads website pictures" ON public.website_pictures FOR SELECT TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admin adds website pictures" ON public.website_pictures FOR INSERT TO authenticated
WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admin changes website pictures" ON public.website_pictures FOR UPDATE TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admin removes website pictures" ON public.website_pictures FOR DELETE TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));