
CREATE TYPE public.app_role AS ENUM ('owner','member');
CREATE TYPE public.plan_status AS ENUM ('draft','active','completed','abandoned');
CREATE TYPE public.bit_type AS ENUM ('concept','research','practice','review');
CREATE TYPE public.practice_format AS ENUM ('question','reflection','challenge');
CREATE TYPE public.bit_status AS ENUM ('pending','presented','done','skipped');
CREATE TYPE public.note_kind AS ENUM ('question','answer','practice_attempt','quick_check_answer','takeaway');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE TABLE public.invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  invited_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.invites TO authenticated;
GRANT ALL ON public.invites TO service_role;
ALTER TABLE public.invites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner manages invites" ON public.invites FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'owner')) WITH CHECK (public.has_role(auth.uid(),'owner'));

CREATE OR REPLACE FUNCTION public.normalize_invite_email()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.email := lower(trim(NEW.email)); RETURN NEW; END $$;
CREATE TRIGGER invites_normalize BEFORE INSERT OR UPDATE ON public.invites
  FOR EACH ROW EXECUTE FUNCTION public.normalize_invite_email();

CREATE OR REPLACE FUNCTION public.is_invited()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.invites WHERE email = lower(coalesce(auth.jwt()->>'email','')))
$$;

CREATE TABLE public.settings (
  user_id uuid PRIMARY KEY,
  timezone text,
  daily_run_time time,
  default_research_window_months int NOT NULL DEFAULT 3,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.settings TO authenticated;
GRANT ALL ON public.settings TO service_role;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own settings" ON public.settings FOR ALL TO authenticated
  USING (user_id = auth.uid() AND public.is_invited()) WITH CHECK (user_id = auth.uid() AND public.is_invited());

CREATE TABLE public.plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  topic text NOT NULL,
  goal text,
  language text NOT NULL DEFAULT 'en',
  status public.plan_status NOT NULL DEFAULT 'draft',
  research_window_months int,
  start_date date,
  end_date date,
  final_review text,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX plans_one_active_per_user ON public.plans(user_id) WHERE status = 'active';
GRANT SELECT, INSERT, UPDATE, DELETE ON public.plans TO authenticated;
GRANT ALL ON public.plans TO service_role;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own plans" ON public.plans FOR ALL TO authenticated
  USING (user_id = auth.uid() AND public.is_invited()) WITH CHECK (user_id = auth.uid() AND public.is_invited());

CREATE OR REPLACE FUNCTION public.owns_plan(_plan_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.plans WHERE id = _plan_id AND user_id = auth.uid()) AND public.is_invited()
$$;

CREATE TABLE public.weeks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.plans(id) ON DELETE CASCADE,
  number int NOT NULL CHECK (number BETWEEN 1 AND 4),
  title text NOT NULL,
  goal text,
  UNIQUE (plan_id, number)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.weeks TO authenticated;
GRANT ALL ON public.weeks TO service_role;
ALTER TABLE public.weeks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own weeks" ON public.weeks FOR ALL TO authenticated
  USING (public.owns_plan(plan_id)) WITH CHECK (public.owns_plan(plan_id));

CREATE TABLE public.bits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  week_id uuid NOT NULL REFERENCES public.weeks(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES public.plans(id) ON DELETE CASCADE,
  position int NOT NULL,
  day_label text,
  type public.bit_type NOT NULL DEFAULT 'concept',
  practice_format public.practice_format,
  title text NOT NULL,
  objective text,
  research_window_months int,
  content text,
  reference_answer text,
  status public.bit_status NOT NULL DEFAULT 'pending',
  presented_at timestamptz,
  completed_at timestamptz
);
CREATE INDEX bits_plan_position ON public.bits(plan_id, position);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bits TO authenticated;
GRANT ALL ON public.bits TO service_role;
ALTER TABLE public.bits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own bits" ON public.bits FOR ALL TO authenticated
  USING (public.owns_plan(plan_id)) WITH CHECK (public.owns_plan(plan_id));

CREATE OR REPLACE FUNCTION public.owns_bit(_bit_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.bits b JOIN public.plans p ON p.id = b.plan_id
    WHERE b.id = _bit_id AND p.user_id = auth.uid()) AND public.is_invited()
$$;

CREATE TABLE public.sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bit_id uuid NOT NULL REFERENCES public.bits(id) ON DELETE CASCADE,
  title text NOT NULL,
  url text,
  publisher text,
  published_date date,
  why_it_matters text
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sources TO authenticated;
GRANT ALL ON public.sources TO service_role;
ALTER TABLE public.sources ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own sources" ON public.sources FOR ALL TO authenticated
  USING (public.owns_bit(bit_id)) WITH CHECK (public.owns_bit(bit_id));

CREATE TABLE public.notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bit_id uuid NOT NULL REFERENCES public.bits(id) ON DELETE CASCADE,
  kind public.note_kind NOT NULL,
  text text NOT NULL,
  claude_response text,
  covered_later_by uuid REFERENCES public.bits(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notes TO authenticated;
GRANT ALL ON public.notes TO service_role;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own notes" ON public.notes FOR ALL TO authenticated
  USING (public.owns_bit(bit_id)) WITH CHECK (public.owns_bit(bit_id));

-- Bootstrap: first user becomes owner and is invited; everyone gets a settings row
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(424242);
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'owner') THEN
    INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, 'owner');
    IF NEW.email IS NOT NULL THEN
      INSERT INTO public.invites(email, invited_by) VALUES (lower(NEW.email), NEW.id)
      ON CONFLICT (email) DO NOTHING;
    END IF;
  ELSE
    INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, 'member') ON CONFLICT DO NOTHING;
  END IF;
  INSERT INTO public.settings(user_id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
