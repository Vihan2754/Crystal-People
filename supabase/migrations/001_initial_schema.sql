create table public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  employee_id text unique not null,
  full_name text not null,
  email text unique not null,
  department text,
  designation text,
  role text not null check (role in ('manager','employee')),
  avatar_url text,
  joining_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.performance_reviews (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.user_profiles(id),
  manager_id uuid not null references public.user_profiles(id),
  review_month date not null check (extract(day from review_month) = 1),
  output_quality int not null check (output_quality between 1 and 5),
  attendance int not null check (attendance between 1 and 5),
  teamwork int not null check (teamwork between 1 and 5),
  overall_score numeric(3,2) generated always as
    (round((output_quality + attendance + teamwork) / 3.0, 2)) stored,
  output_quality_note text,
  attendance_note text,
  teamwork_note text,
  comment text not null check (length(btrim(comment)) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (employee_id, review_month)
);

create table public.ai_performance_insights (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.user_profiles(id),
  period_start date not null,
  period_end date not null,
  insights jsonb not null,
  generated_at timestamptz not null default now()
);

create index on public.performance_reviews (manager_id);
create index on public.performance_reviews (review_month);
create index on public.ai_performance_insights (employee_id, generated_at desc);

create function public.touch_row() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

create function public.guard_review() returns trigger language plpgsql as $$
begin
  new.review_month := date_trunc('month', new.review_month)::date;
  if new.review_month > date_trunc('month', now() at time zone 'Asia/Kolkata')::date then
    raise exception 'future_review_month';
  end if;
  if tg_op = 'UPDATE' then
    if new.employee_id <> old.employee_id or new.review_month <> old.review_month then
      raise exception 'review_identity_is_immutable';
    end if;
    new.created_at := old.created_at;
    new.updated_at := now();
  end if;
  return new;
end $$;

create trigger profiles_touch before update on public.user_profiles
  for each row execute function public.touch_row();
create trigger reviews_guard before insert or update on public.performance_reviews
  for each row execute function public.guard_review();
