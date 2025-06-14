-- Users table (assumes using Supabase Auth for auth.users)
create table users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  name text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Folders
create table template_folder (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  user_id uuid references users(id) on delete set null,
  parent_id uuid references template_folder(id) on delete set null
);

-- Email templates
create table email_template (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  default_content text not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  user_id uuid references users(id) on delete set null,
  is_system boolean default false,
  folderer_id uuid,
  constraint fk_folder foreign key (folderer_id) references template_folder(id)
);

-- Template variables
create type variable_type as enum ('TEXT', 'DATE', 'NUMBER', 'EMAIL', 'URL', 'BOOLEAN');

create table template_variable (
  id uuid primary key default gen_random_uuid(),
  key text not null,
  name text not null,
  type variable_type default 'TEXT',
  default_value text,
  description text,
  required boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  email_template_id uuid not null references email_template(id) on delete cascade,
  unique (email_template_id, key)
);

-- Preview data
create table preview_data (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  data jsonb not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  email_template_id uuid not null references email_template(id) on delete cascade
);

create index idx_preview_data_template on preview_data(email_template_id);

-- Saved email templates
create table saved_email_template (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  content text not null,
  variable_values jsonb not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  user_id uuid not null references users(id)
);

-- Sent emails
create type email_status as enum ('DRAFT', 'SENT', 'FAILED', 'DELIVERED', 'OPENED');

create table sent_email (
  id uuid primary key default gen_random_uuid(),
  recipient text not null,
  subject text not null,
  content text not null,
  sent_at timestamptz default now(),
  status email_status default 'SENT',
  user_id uuid not null references users(id),
  template_id uuid references saved_email_template(id)
);

-- EmailTemplateBackground
create table email_template_background (
  id uuid primary key default gen_random_uuid(),
  body_bg_color text default '#D9D9D9',
  container_bg_color text default '#FFFFFF',
  header_bg_color text default '#2b8fbe',
  content_bg_color text default '#FFFFFF',
  footer_bg_color text default '#2b8fbe',
  max_width text default '650px',
  email_template_id uuid not null unique references email_template(id) on delete cascade,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- EmailTemplateHeaderFooter
create table email_template_header_footer (
  id uuid primary key default gen_random_uuid(),
  settings jsonb not null,
  email_template_id uuid not null unique references email_template(id) on delete cascade,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);