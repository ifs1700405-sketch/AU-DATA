alter table public.profiles
  add column if not exists aspfiy_account_number text,
  add column if not exists aspfiy_bank_name text,
  add column if not exists aspfiy_account_name text;
