-- Referral fields on profiles
alter table public.profiles add column referral_code text unique;
alter table public.profiles add column referred_by uuid;

-- Daily streak tracking on the wallet
alter table public.account_wallets add column streak integer not null default 0;
alter table public.account_wallets add column last_claim_day date;

-- Prompt history (extension, error doctor, assistant)
create table public.prompt_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  text text not null,
  source text not null default 'extension' check (source in ('extension','error_doctor','assistant')),
  created_at timestamptz not null default now()
);
grant select, insert, delete on public.prompt_history to authenticated;
grant all on public.prompt_history to service_role;
alter table public.prompt_history enable row level security;
create policy "Users manage own prompt history" on public.prompt_history for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Daily bonus claim with 7-day streak
create or replace function public.shekh_claim_daily()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  w public.account_wallets;
  today date := (now() at time zone 'Asia/Dhaka')::date;
  new_streak integer;
  reward integer;
begin
  if uid is null then raise exception 'Sign in required'; end if;
  insert into public.account_wallets(user_id) values (uid) on conflict do nothing;
  select * into w from public.account_wallets where user_id = uid for update;
  if w.last_claim_day = today then raise exception 'Today''s bonus was already claimed. Come back after midnight (Bangladesh time).'; end if;
  new_streak := case when w.last_claim_day = today - 1 then w.streak + 1 else 1 end;
  reward := case when new_streak % 7 = 0 then 25 else 5 end;
  update public.account_wallets set
    balance = balance + reward,
    total_received = total_received + reward,
    streak = new_streak,
    last_claim_day = today,
    updated_at = now()
  where user_id = uid returning * into w;
  insert into public.account_transactions(user_id, amount, balance, kind, note)
  values (uid, reward, w.balance, 'daily_claim', 'Streak day ' || new_streak);
  return jsonb_build_object('reward', reward, 'streak', new_streak, 'balance', w.balance);
end $$;

-- Apply a referral code (once per account, both sides get 5 credits)
create or replace function public.shekh_apply_referral(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  me public.profiles;
  referrer public.profiles;
  w public.account_wallets;
begin
  if uid is null then raise exception 'Sign in required'; end if;
  select * into me from public.profiles where id = uid;
  if not found then raise exception 'Profile not found.'; end if;
  if me.referred_by is not null then return jsonb_build_object('applied', false, 'reason', 'already_referred'); end if;
  select * into referrer from public.profiles where referral_code = upper(trim(p_code));
  if not found then raise exception 'That referral code does not exist.'; end if;
  if referrer.id = uid then raise exception 'You cannot use your own referral code.'; end if;
  update public.profiles set referred_by = referrer.id where id = uid;
  -- bonus for the new user
  insert into public.account_wallets(user_id) values (uid) on conflict do nothing;
  update public.account_wallets set balance = balance + 5, total_received = total_received + 5, updated_at = now()
  where user_id = uid returning * into w;
  insert into public.account_transactions(user_id, amount, balance, kind, note)
  values (uid, 5, w.balance, 'referral_bonus', 'Joined with a referral code');
  -- bonus for the referrer
  insert into public.account_wallets(user_id) values (referrer.id) on conflict do nothing;
  update public.account_wallets set balance = balance + 5, total_received = total_received + 5, updated_at = now()
  where user_id = referrer.id returning * into w;
  insert into public.account_transactions(user_id, amount, balance, kind, note)
  values (referrer.id, 5, w.balance, 'referral_bonus', 'A friend joined with your code');
  return jsonb_build_object('applied', true);
end $$;

-- Account sync now also ensures a referral code and reports streak/referrals
create or replace function public.shekh_account_sync()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  u auth.users;
  w public.account_wallets;
  p public.profiles;
  special boolean;
  today date := (now() at time zone 'Asia/Dhaka')::date;
  rewarded boolean := false;
  tx_id uuid;
  ref_count integer;
begin
  if uid is null then raise exception 'Sign in required'; end if;
  select * into u from auth.users where id = uid;
  special := lower(u.email) = 'mdsafi20299@gmail.com' and u.email_confirmed_at is not null;
  insert into public.profiles (id) values (uid) on conflict do nothing;
  insert into public.account_wallets (user_id) values (uid) on conflict do nothing;
  update public.profiles set referral_code = 'SP-' || upper(substr(md5(uid::text), 1, 6))
  where id = uid and referral_code is null;
  select * into p from public.profiles where id = uid;
  select * into w from public.account_wallets where user_id = uid for update;
  if special then
    insert into public.account_trials (user_id, kind, expires_at) values (uid, 'unlimited', null)
      on conflict (user_id) do update set kind = 'unlimited', expires_at = null;
    insert into public.account_transactions (user_id, amount, balance, kind, reward_day)
      values (uid, 100, w.balance + 100, 'daily_reward', today) on conflict do nothing returning id into tx_id;
    if tx_id is not null then
      update public.account_wallets set balance = balance + 100, total_received = total_received + 100, updated_at = now() where user_id = uid;
      rewarded := true;
    end if;
  end if;
  select count(*) into ref_count from public.profiles where referred_by = uid;
  return jsonb_build_object(
    'email', u.email, 'createdAt', u.created_at, 'verified', u.email_confirmed_at is not null,
    'special', special, 'rewardedToday', rewarded, 'rewardDay', today,
    'referralCode', p.referral_code, 'referralCount', ref_count,
    'streak', w.streak, 'claimedToday', w.last_claim_day = today
  );
end $$;

-- Extension preparations also record prompt history for account-linked licenses
create or replace function public.shekh_prepare(p_device_hash text, p_request_id uuid, p_text text default null)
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
    if p_text is not null and length(trim(p_text)) > 0 then
      insert into public.prompt_history(user_id, text, source) values (l.owner_user_id, left(p_text, 20000), 'extension');
    end if;
    return jsonb_build_object('credits', w.balance, 'initialCredits', w.total_received, 'duplicate', false, 'account', true);
  end if;
  if l.credits < 2 then raise exception 'Your free trial credits are finished. Activate another eligible license.'; end if;
  update public.licenses set credits = credits - 2 where id = l.id returning * into l;
  insert into public.credit_transactions(license_id, request_id, amount, balance, kind)
  values (l.id, p_request_id, -2, l.credits, 'manual_prompt_prepared');
  return jsonb_build_object('credits', l.credits, 'initialCredits', l.initial_credits, 'duplicate', false);
end $$;