CREATE OR REPLACE FUNCTION public.shekh_admin_record_payment(p_target uuid, p_amount_bdt integer, p_credits integer, p_method text, p_sender text, p_trx_id text, p_note text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
declare w public.account_wallets; rid uuid;
begin
  if not public.shekh_is_admin() then raise exception 'Administrator access is required.'; end if;
  if p_amount_bdt is null or p_amount_bdt <= 0 or p_amount_bdt > 1000000 then raise exception 'Enter a valid amount.'; end if;
  if p_credits is null or p_credits <= 0 or p_credits > 100000 then raise exception 'Enter a valid credit amount.'; end if;
  if p_method not in ('bkash','nagad') then raise exception 'Choose bKash or Nagad.'; end if;
  if coalesce(trim(p_trx_id),'') = '' then raise exception 'Transaction ID is required.'; end if;
  if not exists (select 1 from auth.users where id = p_target) then raise exception 'User not found.'; end if;
  if exists (select 1 from public.payment_requests where lower(trx_id) = lower(trim(p_trx_id)) and status = 'approved') then
    raise exception 'This transaction ID was already approved.';
  end if;
  insert into public.payment_requests(user_id, pack_label, amount_bdt, credits, method, sender_number, trx_id, status, admin_note, reviewed_by, reviewed_at)
  values (p_target, 'Admin entry', p_amount_bdt, p_credits, p_method, coalesce(nullif(trim(p_sender),''),'—'), trim(p_trx_id), 'approved', nullif(trim(coalesce(p_note,'')),''), auth.uid(), now())
  returning id into rid;
  insert into public.account_wallets(user_id, balance, total_received, total_used) values (p_target, 0, 0, 0) on conflict (user_id) do nothing;
  update public.account_wallets set balance = balance + p_credits, total_received = total_received + p_credits, updated_at = now()
  where user_id = p_target returning * into w;
  insert into public.account_transactions(user_id, amount, balance, kind, note)
  values (p_target, p_credits, w.balance, 'recharge', p_method || ' ' || trim(p_trx_id));
  return jsonb_build_object('id', rid, 'balance', w.balance);
end $$;
REVOKE ALL ON FUNCTION public.shekh_admin_record_payment(uuid, integer, integer, text, text, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.shekh_admin_record_payment(uuid, integer, integer, text, text, text, text) TO authenticated;