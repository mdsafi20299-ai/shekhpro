-- Recharge requests (bKash/Nagad manual payments)
create table public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  pack_label text not null,
  amount_bdt integer not null check (amount_bdt > 0),
  credits integer not null check (credits > 0),
  method text not null check (method in ('bkash','nagad')),
  sender_number text not null,
  trx_id text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
grant select, insert on public.payment_requests to authenticated;
grant all on public.payment_requests to service_role;
alter table public.payment_requests enable row level security;
create policy "Users read own payment requests, admins read all"
  on public.payment_requests for select to authenticated
  using (auth.uid() = user_id or public.shekh_is_admin());
create policy "Users create own pending payment requests"
  on public.payment_requests for insert to authenticated
  with check (auth.uid() = user_id and status = 'pending');

-- Optional note on account transactions (admin grants, recharges)
alter table public.account_transactions add column note text;

-- Admin: grant or deduct credits for any account
create or replace function public.shekh_admin_grant_credit(p_target uuid, p_amount integer, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare w public.account_wallets;
begin
  if not public.shekh_is_admin() then raise exception 'Administrator access is required.'; end if;
  if p_amount is null or p_amount = 0 then raise exception 'Amount cannot be zero.'; end if;
  insert into public.account_wallets(user_id, balance, total_received, total_used)
  values (p_target, 0, 0, 0) on conflict (user_id) do nothing;
  select * into w from public.account_wallets where user_id = p_target for update;
  if w.balance + p_amount < 0 then raise exception 'Balance cannot go below zero.'; end if;
  update public.account_wallets set
    balance = balance + p_amount,
    total_received = total_received + greatest(p_amount, 0),
    total_used = total_used + greatest(-p_amount, 0),
    updated_at = now()
  where user_id = p_target returning * into w;
  insert into public.account_transactions(user_id, amount, balance, kind, note)
  values (p_target, p_amount, w.balance, 'admin_grant', p_note);
  return jsonb_build_object('balance', w.balance);
end $$;

-- Admin: approve or reject a recharge request
create or replace function public.shekh_review_payment(p_request_id uuid, p_approve boolean, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.payment_requests; w public.account_wallets;
begin
  if not public.shekh_is_admin() then raise exception 'Administrator access is required.'; end if;
  select * into r from public.payment_requests where id = p_request_id for update;
  if not found then raise exception 'Payment request not found.'; end if;
  if r.status <> 'pending' then raise exception 'This request was already reviewed.'; end if;
  if p_approve then
    insert into public.account_wallets(user_id, balance, total_received, total_used)
    values (r.user_id, 0, 0, 0) on conflict (user_id) do nothing;
    update public.account_wallets set
      balance = balance + r.credits,
      total_received = total_received + r.credits,
      updated_at = now()
    where user_id = r.user_id returning * into w;
    insert into public.account_transactions(user_id, amount, balance, kind, note)
    values (r.user_id, r.credits, w.balance, 'recharge', r.method || ' ' || r.trx_id);
  end if;
  update public.payment_requests set
    status = case when p_approve then 'approved' else 'rejected' end,
    admin_note = p_note,
    reviewed_by = auth.uid(),
    reviewed_at = now()
  where id = r.id;
  return jsonb_build_object('status', case when p_approve then 'approved' else 'rejected' end);
end $$;

-- Admin: list registered accounts with balances
create or replace function public.shekh_admin_users()
returns table(user_id uuid, email text, full_name text, balance integer, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select u.id, u.email, p.full_name, coalesce(w.balance, 0), u.created_at
  from auth.users u
  left join public.profiles p on p.id = u.id
  left join public.account_wallets w on w.user_id = u.id
  where public.shekh_is_admin()
  order by u.created_at desc
$$;

-- Initial administrator: assigned explicitly to the owner's email on signup
create or replace function public.shekh_grant_initial_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if lower(new.email) = 'mdsafi20277@gmail.com' then
    insert into public.user_roles(user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end $$;
create trigger on_auth_user_created_admin
  after insert on auth.users
  for each row execute function public.shekh_grant_initial_admin();

-- Extension sync: licenses claimed to an account spend the account wallet
create or replace function public.shekh_prepare(p_device_hash text, p_request_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare l public.licenses; tx public.credit_transactions; w public.account_wallets; bal integer;
begin
  select * into l from public.licenses where device_hash = p_device_hash for update;
  if not found or l.status <> 'active' then raise exception 'License is not active'; end if;
  if l.owner_user_id is not null then
    select balance into bal from public.account_wallets where user_id = l.owner_user_id;
  else
    bal := l.credits;
  end if;
  select * into tx from public.credit_transactions where license_id = l.id and request_id = p_request_id;
  if found then
    return jsonb_build_object('credits', coalesce(bal, 0), 'initialCredits', l.initial_credits, 'duplicate', true);
  end if;
  if l.owner_user_id is not null then
    select * into w from public.account_wallets where user_id = l.owner_user_id for update;
    if not found or w.balance < 2 then
      raise exception 'Your account balance is too low. Recharge credits on your Shekh Pro profile.';
    end if;
    update public.account_wallets set balance = balance - 2, total_used = total_used + 2, updated_at = now()
    where user_id = l.owner_user_id returning * into w;
    insert into public.account_transactions(user_id, amount, balance, kind)
    values (l.owner_user_id, -2, w.balance, 'extension_prompt');
    insert into public.credit_transactions(license_id, request_id, amount, balance, kind)
    values (l.id, p_request_id, -2, w.balance, 'manual_prompt_prepared');
    return jsonb_build_object('credits', w.balance, 'initialCredits', w.total_received, 'duplicate', false, 'account', true);
  end if;
  if l.credits < 2 then raise exception 'Your free trial credits are finished. Activate another eligible license.'; end if;
  update public.licenses set credits = credits - 2 where id = l.id returning * into l;
  insert into public.credit_transactions(license_id, request_id, amount, balance, kind)
  values (l.id, p_request_id, -2, l.credits, 'manual_prompt_prepared');
  return jsonb_build_object('credits', l.credits, 'initialCredits', l.initial_credits, 'duplicate', false);
end $$;