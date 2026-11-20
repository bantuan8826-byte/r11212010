ALTER TABLE public.cash_orders ADD COLUMN pickup_at timestamptz;
CREATE TABLE public.employee_accounts (user_id uuid PRIMARY KEY, username text NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9][a-z0-9._-]{2,31}$'), active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.employee_accounts TO authenticated;
GRANT ALL ON public.employee_accounts TO service_role;
ALTER TABLE public.employee_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads employee accounts" ON public.employee_accounts FOR SELECT TO authenticated USING (public.is_store_owner());
CREATE OR REPLACE FUNCTION public.has_store_access(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT public.has_role(_user_id, 'admin') OR EXISTS (SELECT 1 FROM public.employee_accounts WHERE user_id = _user_id AND active); $$;
REVOKE ALL ON FUNCTION public.has_store_access(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_store_access(uuid) TO authenticated;
ALTER POLICY "Admins read cash orders" ON public.cash_orders USING (public.has_store_access(auth.uid()));
ALTER POLICY "Admins update cash orders" ON public.cash_orders USING (public.has_store_access(auth.uid())) WITH CHECK (public.has_store_access(auth.uid()));
ALTER POLICY "Admins insert content" ON public.site_content WITH CHECK (public.has_store_access(auth.uid()));
ALTER POLICY "Admins update content" ON public.site_content USING (public.has_store_access(auth.uid())) WITH CHECK (public.has_store_access(auth.uid()));
ALTER POLICY "Admins delete content" ON public.site_content USING (public.has_store_access(auth.uid()));
CREATE OR REPLACE FUNCTION public.assign_first_admin() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE capacity integer;
BEGIN
 IF NEW.email_confirmed_at IS NULL OR lower(NEW.email) LIKE '%@staff.huhu.invalid' THEN RETURN NEW; END IF;
 PERFORM pg_advisory_xact_lock(74112010);
 SELECT admin_limit INTO capacity FROM public.admin_settings WHERE id = true FOR UPDATE;
 IF (SELECT count(*) FROM public.user_roles WHERE role = 'admin') < capacity THEN INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT (user_id, role) DO NOTHING; END IF;
 RETURN NEW;
END; $$;
CREATE OR REPLACE FUNCTION public.register_employee(target_user_id uuid, login_name text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(74112010);
 IF NOT public.is_store_owner() THEN RAISE EXCEPTION 'Forbidden'; END IF;
 IF login_name IS NULL OR login_name !~ '^[a-z0-9][a-z0-9._-]{2,31}$' THEN RAISE EXCEPTION 'Invalid username'; END IF;
 IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = target_user_id AND email = login_name || '@staff.huhu.invalid' AND email_confirmed_at IS NOT NULL) OR public.has_role(target_user_id, 'admin') THEN RAISE EXCEPTION 'Invalid employee account'; END IF;
 INSERT INTO public.employee_accounts(user_id, username) VALUES (target_user_id, login_name);
END; $$;
REVOKE ALL ON FUNCTION public.register_employee(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_employee(uuid, text) TO authenticated;
CREATE OR REPLACE FUNCTION public.set_employee_active(target_user_id uuid, enabled boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(74112010);
 IF NOT public.is_store_owner() THEN RAISE EXCEPTION 'Forbidden'; END IF;
 IF enabled IS NULL THEN RAISE EXCEPTION 'Invalid status'; END IF;
 UPDATE public.employee_accounts SET active = enabled WHERE user_id = target_user_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Employee not found'; END IF;
END; $$;
REVOKE ALL ON FUNCTION public.set_employee_active(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_employee_active(uuid, boolean) TO authenticated;