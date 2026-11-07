CREATE TABLE public.admin_settings (
 id boolean PRIMARY KEY DEFAULT true CHECK (id),
 admin_limit integer NOT NULL DEFAULT 1 CHECK (admin_limit >= 1),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.admin_settings TO authenticated;
GRANT ALL ON public.admin_settings TO service_role;
ALTER TABLE public.admin_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read settings" ON public.admin_settings FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update settings" ON public.admin_settings FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
INSERT INTO public.admin_settings (id, admin_limit) SELECT true, greatest(1, count(*)::integer) FROM public.user_roles WHERE role = 'admin';
CREATE OR REPLACE FUNCTION public.assign_first_admin() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE capacity integer;
BEGIN
 IF NEW.email_confirmed_at IS NULL THEN RETURN NEW; END IF;
 PERFORM pg_advisory_xact_lock(74112010);
 SELECT admin_limit INTO capacity FROM public.admin_settings WHERE id = true FOR UPDATE;
 IF (SELECT count(*) FROM public.user_roles WHERE role = 'admin') < capacity THEN
  INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT (user_id, role) DO NOTHING;
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER grant_admin_on_confirmation AFTER UPDATE OF email_confirmed_at ON auth.users FOR EACH ROW WHEN (OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL) EXECUTE FUNCTION public.assign_first_admin();
CREATE OR REPLACE FUNCTION public.set_admin_capacity(new_limit integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 PERFORM pg_advisory_xact_lock(74112010);
 IF new_limit < greatest(1, (SELECT count(*)::integer FROM public.user_roles WHERE role = 'admin')) THEN RAISE EXCEPTION 'Limit below current administrator count'; END IF;
 UPDATE public.admin_settings SET admin_limit = new_limit, updated_at = now() WHERE id = true;
END;
$$;
REVOKE ALL ON FUNCTION public.set_admin_capacity(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_admin_capacity(integer) TO authenticated;
REVOKE UPDATE ON public.admin_settings FROM authenticated;
CREATE OR REPLACE FUNCTION public.admin_capacity_status() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 RETURN jsonb_build_object('limit', (SELECT admin_limit FROM public.admin_settings WHERE id = true), 'count', (SELECT count(*) FROM public.user_roles WHERE role = 'admin'));
END;
$$;
REVOKE ALL ON FUNCTION public.admin_capacity_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_capacity_status() TO authenticated;
CREATE TABLE public.cash_orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 order_number text NOT NULL UNIQUE DEFAULT ('C-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))),
 cart_id text NOT NULL UNIQUE,
 customer_name text NOT NULL,
 phone text NOT NULL,
 note text NOT NULL DEFAULT '',
 items jsonb NOT NULL,
 total numeric(12,2) NOT NULL,
 currency text NOT NULL DEFAULT 'TWD',
 payment_status text NOT NULL DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING','PAID')),
 fulfillment_status text NOT NULL DEFAULT 'UNFULFILLED' CHECK (fulfillment_status IN ('UNFULFILLED','FULFILLED')),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.cash_orders TO authenticated;
GRANT ALL ON public.cash_orders TO service_role;
ALTER TABLE public.cash_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read cash orders" ON public.cash_orders FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update cash orders" ON public.cash_orders FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));