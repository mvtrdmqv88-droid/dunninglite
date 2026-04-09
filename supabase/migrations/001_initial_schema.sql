-- DunningLite initial schema

create table if not exists stripe_connections (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  stripe_webhook_secret text not null,
  stripe_account_name text,
  created_at timestamptz default now()
);

create table if not exists failed_payments (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  connection_id uuid references stripe_connections,
  stripe_invoice_id text not null unique,
  stripe_customer_id text not null,
  customer_email text not null,
  amount numeric not null,
  currency text default 'usd',
  status text check (status in ('pending','retrying','recovered','churned')) default 'pending',
  retry_count int default 0,
  next_retry_at timestamptz,
  recovered_at timestamptz,
  created_at timestamptz default now()
);

create table if not exists email_logs (
  id uuid default gen_random_uuid() primary key,
  payment_id uuid references failed_payments,
  template text not null,
  sent_at timestamptz default now(),
  resend_id text
);

create table if not exists licenses (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  license_key text not null unique,
  plan text default 'pro',
  expires_at timestamptz,
  paypal_order_id text,
  created_at timestamptz default now()
);

-- Row Level Security
alter table stripe_connections enable row level security;
alter table failed_payments enable row level security;
alter table email_logs enable row level security;
alter table licenses enable row level security;

-- Policies: users can only see their own data
create policy "Users own connections" on stripe_connections
  for all using (auth.uid() = user_id);

create policy "Users own payments" on failed_payments
  for all using (auth.uid() = user_id);

create policy "Users own email logs via payments" on email_logs
  for select using (
    exists (
      select 1 from failed_payments fp
      where fp.id = email_logs.payment_id
        and fp.user_id = auth.uid()
    )
  );

create policy "Users own licenses" on licenses
  for all using (auth.uid() = user_id);

-- Indexes for common query patterns
create index if not exists idx_failed_payments_user_id on failed_payments(user_id);
create index if not exists idx_failed_payments_status on failed_payments(status);
create index if not exists idx_failed_payments_next_retry on failed_payments(next_retry_at) where status in ('pending', 'retrying');
create index if not exists idx_stripe_connections_user on stripe_connections(user_id);
create index if not exists idx_licenses_user on licenses(user_id);
