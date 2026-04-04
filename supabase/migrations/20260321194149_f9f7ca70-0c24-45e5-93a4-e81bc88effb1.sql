-- User roles
CREATE TYPE public.app_role AS ENUM ('lawyer', 'survivor');

-- Profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- User roles table
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function for role checking
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Clients (cases managed by lawyers)
CREATE TABLE public.clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lawyer_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  case_ref text,
  did_hash text NOT NULL,
  status text DEFAULT 'active',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;

-- Sessions per client
CREATE TABLE public.sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id) ON DELETE CASCADE NOT NULL,
  session_number int NOT NULL,
  merkle_root text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;

-- Sensory fragments
CREATE TABLE public.fragments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid REFERENCES public.sessions(id) ON DELETE CASCADE NOT NULL,
  client_id uuid REFERENCES public.clients(id) ON DELETE CASCADE NOT NULL,
  type text NOT NULL CHECK (type IN ('sound', 'smell', 'haptic', 'visual')),
  x float NOT NULL,
  y float NOT NULL,
  z float NOT NULL,
  confidence float DEFAULT 0.7,
  label text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.fragments ENABLE ROW LEVEL SECURITY;

-- Cognitive commits
CREATE TABLE public.commits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id) ON DELETE CASCADE NOT NULL,
  session_id uuid REFERENCES public.sessions(id) ON DELETE CASCADE NOT NULL,
  hash text NOT NULL,
  parent_hash text,
  message text,
  fragment_count int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.commits ENABLE ROW LEVEL SECURITY;

-- Audit logs for chain of custody
CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  client_id uuid REFERENCES public.clients(id) ON DELETE CASCADE NOT NULL,
  action text NOT NULL,
  merkle_hash text NOT NULL,
  parent_hash text,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Lawyers see own clients" ON public.clients FOR SELECT USING (auth.uid() = lawyer_id);
CREATE POLICY "Lawyers insert own clients" ON public.clients FOR INSERT WITH CHECK (auth.uid() = lawyer_id);
CREATE POLICY "Lawyers update own clients" ON public.clients FOR UPDATE USING (auth.uid() = lawyer_id);
CREATE POLICY "Lawyers delete own clients" ON public.clients FOR DELETE USING (auth.uid() = lawyer_id);

CREATE POLICY "Access sessions through client" ON public.sessions FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.clients WHERE clients.id = sessions.client_id AND clients.lawyer_id = auth.uid())
);
CREATE POLICY "Insert sessions through client" ON public.sessions FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.clients WHERE clients.id = sessions.client_id AND clients.lawyer_id = auth.uid())
);

CREATE POLICY "Access fragments through client" ON public.fragments FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.clients WHERE clients.id = fragments.client_id AND clients.lawyer_id = auth.uid())
);
CREATE POLICY "Insert fragments through client" ON public.fragments FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.clients WHERE clients.id = fragments.client_id AND clients.lawyer_id = auth.uid())
);
CREATE POLICY "Update fragments through client" ON public.fragments FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.clients WHERE clients.id = fragments.client_id AND clients.lawyer_id = auth.uid())
);
CREATE POLICY "Delete fragments through client" ON public.fragments FOR DELETE USING (
  EXISTS (SELECT 1 FROM public.clients WHERE clients.id = fragments.client_id AND clients.lawyer_id = auth.uid())
);

CREATE POLICY "Access commits through client" ON public.commits FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.clients WHERE clients.id = commits.client_id AND clients.lawyer_id = auth.uid())
);
CREATE POLICY "Insert commits through client" ON public.commits FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.clients WHERE clients.id = commits.client_id AND clients.lawyer_id = auth.uid())
);

CREATE POLICY "Lawyers see own audit logs" ON public.audit_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Lawyers insert own audit logs" ON public.audit_logs FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Auto-create profile and default role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (new.id, COALESCE(new.raw_user_meta_data->>'full_name', new.email));
  
  INSERT INTO public.user_roles (user_id, role)
  VALUES (new.id, 'lawyer');
  
  RETURN new;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();