-- Create variable type enum
CREATE TYPE public.variable_type AS ENUM ('TEXT', 'NUMBER', 'EMAIL', 'JSON');

-- Email templates Folder
CREATE TABLE public.template_folder (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NULL,
  created_at timestamp with time zone NULL DEFAULT now(),
  updated_at timestamp with time zone NULL DEFAULT now(),
  user_id uuid NULL,
  parent_id uuid NULL,
  CONSTRAINT template_folder_pkey PRIMARY KEY (id),
  CONSTRAINT template_folder_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES template_folder (id) ON DELETE SET NULL
) TABLESPACE pg_default;

-- Email template table
CREATE TABLE public.email_template (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NULL,
  default_content text NOT NULL,
  created_at timestamp with time zone NULL DEFAULT now(),
  updated_at timestamp with time zone NULL DEFAULT now(),
  user_id uuid NULL,
  is_system boolean NULL DEFAULT false,
  folderer_id uuid NULL,
  CONSTRAINT email_template_pkey PRIMARY KEY (id),
  CONSTRAINT fk_folder FOREIGN KEY (folderer_id) REFERENCES template_folder (id)
) TABLESPACE pg_default;

-- Universal variable
CREATE TABLE public.universal_variable (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  key text NOT NULL,
  name text NOT NULL,
  type public.variable_type NULL DEFAULT 'TEXT'::public.variable_type,
  default_value text NULL,
  description text NULL,
  category text NOT NULL,
  is_system boolean NULL DEFAULT false,
  created_at timestamp with time zone NULL DEFAULT now(),
  updated_at timestamp with time zone NULL DEFAULT now(),
  CONSTRAINT universal_variable_pkey PRIMARY KEY (id),
  CONSTRAINT universal_variable_key_key UNIQUE (key),
  CONSTRAINT universal_variable_category_check CHECK (
    category = ANY (ARRAY['standard'::text, 'custom'::text])
  )
) TABLESPACE pg_default;

-- Template variable usage
CREATE TABLE public.template_variable_usage (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  email_template_id uuid NOT NULL,
  universal_variable_id uuid NOT NULL,
  required boolean NULL DEFAULT false,
  created_at timestamp with time zone NULL DEFAULT now(),
  CONSTRAINT template_variable_usage_pkey PRIMARY KEY (id),
  CONSTRAINT template_variable_usage_email_template_id_universal_variabl_key UNIQUE (email_template_id, universal_variable_id),
  CONSTRAINT template_variable_usage_email_template_id_fkey FOREIGN KEY (email_template_id) REFERENCES email_template (id) ON DELETE CASCADE,
  CONSTRAINT template_variable_usage_universal_variable_id_fkey FOREIGN KEY (universal_variable_id) REFERENCES universal_variable (id) ON DELETE CASCADE
) TABLESPACE pg_default;

-- Preview data
CREATE TABLE public.preview_data (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  data jsonb NOT NULL,
  created_at timestamp with time zone NULL DEFAULT now(),
  updated_at timestamp with time zone NULL DEFAULT now(),
  email_template_id uuid NOT NULL,
  CONSTRAINT preview_data_pkey PRIMARY KEY (id),
  CONSTRAINT preview_data_email_template_id_fkey FOREIGN KEY (email_template_id) REFERENCES email_template (id) ON DELETE CASCADE
) TABLESPACE pg_default;

-- Index for preview data
CREATE INDEX IF NOT EXISTS idx_preview_data_template ON public.preview_data USING btree (email_template_id) TABLESPACE pg_default;

-- Email template background
CREATE TABLE public.email_template_background (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  body_bg_color text NULL DEFAULT '#D9D9D9'::text,
  container_bg_color text NULL DEFAULT '#FFFFFF'::text,
  header_bg_color text NULL DEFAULT '#2b8fbe'::text,
  content_bg_color text NULL DEFAULT '#FFFFFF'::text,
  footer_bg_color text NULL DEFAULT '#2b8fbe'::text,
  max_width text NULL DEFAULT '650px'::text,
  email_template_id uuid NOT NULL,
  created_at timestamp with time zone NULL DEFAULT now(),
  updated_at timestamp with time zone NULL DEFAULT now(),
  CONSTRAINT email_template_background_pkey PRIMARY KEY (id),
  CONSTRAINT email_template_background_email_template_id_key UNIQUE (email_template_id),
  CONSTRAINT email_template_background_email_template_id_fkey FOREIGN KEY (email_template_id) REFERENCES email_template (id) ON DELETE CASCADE
) TABLESPACE pg_default;

-- Email template header footer
CREATE TABLE public.email_template_header_footer (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  settings jsonb NOT NULL,
  email_template_id uuid NOT NULL,
  created_at timestamp with time zone NULL DEFAULT now(),
  updated_at timestamp with time zone NULL DEFAULT now(),
  CONSTRAINT email_template_header_footer_pkey PRIMARY KEY (id),
  CONSTRAINT email_template_header_footer_email_template_id_key UNIQUE (email_template_id),
  CONSTRAINT email_template_header_footer_email_template_id_fkey FOREIGN KEY (email_template_id) REFERENCES email_template (id) ON DELETE CASCADE
) TABLESPACE pg_default;

-- Leads
CREATE TABLE public.leads (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  first_name text NOT NULL,
  last_name text NOT NULL,
  full_name text NOT NULL,
  email text NOT NULL,
  phone text NULL,
  address jsonb NOT NULL,
  company_name text NULL,
  company_address jsonb NULL,
  gym_location text NULL,
  job_title text NULL,
  employee_list_size text NULL,
  employee_key text NULL,
  has_password boolean NULL DEFAULT false,
  source text NULL,
  submitted_at timestamp with time zone NOT NULL DEFAULT now(),
  last_activity_at timestamp with time zone NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'new'::text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  tags text[] NULL DEFAULT ARRAY[]::text[],
  CONSTRAINT leads_pkey PRIMARY KEY (id),
  CONSTRAINT leads_email_key UNIQUE (email)
) TABLESPACE pg_default;

-- Workflows
CREATE TABLE public.workflows (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NULL,
  description text NULL,
  trigger text NULL,
  workflow jsonb NULL,
  enabled boolean NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NULL DEFAULT now(),
  user_id uuid NULL,
  ui_state jsonb NULL,
  CONSTRAINT workflows_pkey PRIMARY KEY (id)
) TABLESPACE pg_default;

-- Index for workflows
CREATE INDEX IF NOT EXISTS idx_workflows_user ON public.workflows USING btree (user_id) TABLESPACE pg_default;

-- Insert standard contact variables
INSERT INTO public.universal_variable (key, name, type, default_value, description, category, is_system) VALUES
('contact.id', 'Contact ID', 'TEXT', '', 'Unique identifier for the contact', 'standard', true),
('contact.first_name', 'First Name', 'TEXT', '', 'Contact first name', 'standard', true),
('contact.last_name', 'Last Name', 'TEXT', '', 'Contact last name', 'standard', true),
('contact.full_name', 'Full Name', 'TEXT', '', 'Contact full name', 'standard', true),
('contact.email', 'Email Address', 'EMAIL', '', 'Contact email address', 'standard', true),
('contact.phone', 'Phone Number', 'TEXT', '', 'Contact phone number', 'standard', true),
('contact.address', 'Address', 'TEXT', '{}', 'Contact address (JSON format)', 'standard', true),
('contact.company_name', 'Company Name', 'TEXT', '', 'Contact company name', 'standard', true),
('contact.company_address', 'Company Address', 'TEXT', '{}', 'Company address (JSON format)', 'standard', true),
('contact.gym_location', 'Gym Location', 'TEXT', '', 'Gym location', 'standard', true),
('contact.job_title', 'Job Title', 'TEXT', '', 'Contact job title', 'standard', true),
('contact.employee_list_size', 'Employee List Size', 'NUMBER', '0', 'Number of employees', 'standard', true),
('contact.employee_key', 'Employee Key', 'TEXT', '', 'Employee key identifier', 'standard', true),
('contact.source', 'Source', 'TEXT', '', 'Contact source', 'standard', true);