-- Cartão presente: 3 meses + 1 mês de bônus (120 dias de acesso).
--
-- Quem compra não precisa ter conta: paga pela InfinitePay e recebe um código
-- (e um cartão para baixar). Quem ganha resgata o código logado na própria
-- conta, e o acesso é somado ao que já tiver, como num pagamento normal.
--
-- Só ADICIONA coisas (tabela e duas funções novas); pode rodar antes do deploy.
-- Idempotente: rodar de novo não quebra nada.

create table if not exists public.gift_cards (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  buyer_name text not null,
  buyer_email text not null,
  recipient_name text,
  message text,
  amount_cents integer not null,
  days integer not null default 120,
  status text not null default 'pending' check (status in ('pending', 'paid', 'redeemed')),
  checkout_url text,
  invoice_slug text,
  transaction_nsu text,
  capture_method text,
  paid_amount integer,
  receipt_url text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  redeemed_by uuid references auth.users (id) on delete set null,
  redeemed_at timestamptz
);

-- Só o servidor (service_role) lê e grava: RLS ligado e sem policy nenhuma.
alter table public.gift_cards enable row level security;
revoke all privileges on table public.gift_cards from anon, authenticated;
grant select, insert, update, delete on public.gift_cards to service_role;

-- Marca o cartão como pago (uma vez só) e devolve o código. Chamada depois que
-- a InfinitePay confirma o pagamento (payment_check).
create or replace function public.mark_gift_paid(p_id uuid, p_slug text, p_tx text, p_method text, p_paid_amount integer, p_receipt text)
returns text
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_code text;
begin
  update gift_cards
     set status = 'paid', paid_at = now(), invoice_slug = p_slug, transaction_nsu = p_tx,
         capture_method = p_method, paid_amount = p_paid_amount, receipt_url = p_receipt
   where id = p_id and status = 'pending'
   returning code into v_code;
  return v_code;
end;
$$;
revoke all on function public.mark_gift_paid(uuid, text, text, text, integer, text) from public, anon, authenticated;
grant execute on function public.mark_gift_paid(uuid, text, text, text, integer, text) to service_role;

-- Resgate: troca o código pago por dias de acesso, numa transação só (o mesmo
-- código não pode ser usado duas vezes). Devolve a nova data de acesso, ou
-- null se o código não existe, não foi pago ou já foi usado.
create or replace function public.redeem_gift_card(p_code text, p_user uuid)
returns timestamptz
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_days integer;
  v_until timestamptz;
begin
  update gift_cards
     set status = 'redeemed', redeemed_by = p_user, redeemed_at = now()
   where code = upper(trim(p_code)) and status = 'paid'
   returning days into v_days;

  if v_days is null then
    return null;
  end if;

  update profiles
     set category = case when category = 'unblocking' then category else 'app' end,
         access_until = greatest(coalesce(access_until, now()), now()) + v_days * interval '1 day'
   where id = p_user
   returning access_until into v_until;

  return v_until;
end;
$$;
revoke all on function public.redeem_gift_card(text, uuid) from public, anon, authenticated;
grant execute on function public.redeem_gift_card(text, uuid) to service_role;
