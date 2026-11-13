ALTER TABLE public.admin_settings ADD COLUMN owner_user_id uuid;
UPDATE public.admin_settings SET owner_user_id = (SELECT user_id FROM public.user_roles WHERE role = 'admin' AND user_id = '99a9c978-314c-4da8-aed5-c4f986c0c1de'::uuid) WHERE id = true;
CREATE OR REPLACE FUNCTION public.is_store_owner() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS (SELECT 1 FROM public.admin_settings WHERE id = true AND owner_user_id = auth.uid()) AND public.has_role(auth.uid(), 'admin'); $$;
REVOKE ALL ON FUNCTION public.is_store_owner() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_store_owner() TO authenticated;
ALTER POLICY "Admins read settings" ON public.admin_settings USING (public.is_store_owner());
ALTER POLICY "Admins update settings" ON public.admin_settings USING (public.is_store_owner()) WITH CHECK (public.is_store_owner());
CREATE OR REPLACE FUNCTION public.admin_capacity_status() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NOT public.is_store_owner() THEN RAISE EXCEPTION 'Forbidden'; END IF;
 RETURN jsonb_build_object('limit', (SELECT admin_limit FROM public.admin_settings WHERE id = true), 'count', (SELECT count(*) FROM public.user_roles WHERE role = 'admin'));
END;
$$;
CREATE OR REPLACE FUNCTION public.set_admin_capacity(new_limit integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(74112010);
 IF NOT public.is_store_owner() THEN RAISE EXCEPTION 'Forbidden'; END IF;
 IF new_limit IS NULL OR new_limit < greatest(1, (SELECT count(*)::integer FROM public.user_roles WHERE role = 'admin')) THEN RAISE EXCEPTION 'Limit below current administrator count'; END IF;
 UPDATE public.admin_settings SET admin_limit = new_limit, updated_at = now() WHERE id = true;
END;
$$;
CREATE OR REPLACE FUNCTION public.list_store_accounts() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NOT public.is_store_owner() THEN RAISE EXCEPTION 'Forbidden'; END IF;
 RETURN (SELECT coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'email', u.email, 'confirmed', u.email_confirmed_at IS NOT NULL, 'isAdmin', public.has_role(u.id, 'admin'), 'isOwner', u.id = s.owner_user_id) ORDER BY u.created_at), '[]'::jsonb) FROM auth.users u CROSS JOIN public.admin_settings s WHERE s.id = true);
END;
$$;
REVOKE ALL ON FUNCTION public.list_store_accounts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_store_accounts() TO authenticated;
CREATE OR REPLACE FUNCTION public.set_store_admin(target_user_id uuid, grant_admin boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE capacity integer; owner_id uuid;
BEGIN
 PERFORM pg_advisory_xact_lock(74112010);
 IF NOT public.is_store_owner() THEN RAISE EXCEPTION 'Forbidden'; END IF;
 SELECT admin_limit, owner_user_id INTO capacity, owner_id FROM public.admin_settings WHERE id = true FOR UPDATE;
 IF target_user_id IS NULL OR grant_admin IS NULL OR NOT EXISTS (SELECT 1 FROM auth.users WHERE id = target_user_id) THEN RAISE EXCEPTION 'Account not found'; END IF;
 IF target_user_id = owner_id THEN RAISE EXCEPTION 'Cannot change main account'; END IF;
 IF grant_admin THEN
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = target_user_id AND email_confirmed_at IS NOT NULL) THEN RAISE EXCEPTION 'Email confirmation required'; END IF;
  IF public.has_role(target_user_id, 'admin') THEN RETURN; END IF;
  IF (SELECT count(*) FROM public.user_roles WHERE role = 'admin') >= capacity THEN RAISE EXCEPTION 'Administrator capacity reached'; END IF;
  INSERT INTO public.user_roles(user_id, role) VALUES (target_user_id, 'admin') ON CONFLICT (user_id, role) DO NOTHING;
 ELSE
  DELETE FROM public.user_roles WHERE user_id = target_user_id AND role = 'admin';
 END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.set_store_admin(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_store_admin(uuid, boolean) TO authenticated;