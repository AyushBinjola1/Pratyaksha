
-- Add environment preset data to sessions
ALTER TABLE public.sessions ADD COLUMN IF NOT EXISTS environment_preset text;
ALTER TABLE public.sessions ADD COLUMN IF NOT EXISTS environment_anchors jsonb DEFAULT '[]'::jsonb;
ALTER TABLE public.sessions ADD COLUMN IF NOT EXISTS incident_type text;

-- Witness sub-vaults (linked to a parent client/case)
CREATE TABLE public.witness_vaults (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  witness_name text NOT NULL,
  witness_type text NOT NULL DEFAULT 'witness',
  did_hash text NOT NULL,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.witness_vaults ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Access witness vaults through client" ON public.witness_vaults
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM clients WHERE clients.id = witness_vaults.client_id AND clients.lawyer_id = auth.uid()));
CREATE POLICY "Insert witness vaults through client" ON public.witness_vaults
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM clients WHERE clients.id = witness_vaults.client_id AND clients.lawyer_id = auth.uid()));
CREATE POLICY "Delete witness vaults through client" ON public.witness_vaults
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM clients WHERE clients.id = witness_vaults.client_id AND clients.lawyer_id = auth.uid()));

-- Document vault
CREATE TABLE public.case_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  name text NOT NULL,
  doc_type text NOT NULL DEFAULT 'general',
  hash text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.case_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Access documents through client" ON public.case_documents
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM clients WHERE clients.id = case_documents.client_id AND clients.lawyer_id = auth.uid()));
CREATE POLICY "Insert documents through client" ON public.case_documents
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM clients WHERE clients.id = case_documents.client_id AND clients.lawyer_id = auth.uid()));
CREATE POLICY "Delete documents through client" ON public.case_documents
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM clients WHERE clients.id = case_documents.client_id AND clients.lawyer_id = auth.uid()));

-- Pattern hashes for Shadow Graph
CREATE TABLE public.pattern_hashes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  pattern_hash text NOT NULL,
  sensory_signature jsonb NOT NULL DEFAULT '{}'::jsonb,
  fragment_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.pattern_hashes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Lawyers see own pattern hashes" ON public.pattern_hashes
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM clients WHERE clients.id = pattern_hashes.client_id AND clients.lawyer_id = auth.uid()));
CREATE POLICY "Insert pattern hashes through client" ON public.pattern_hashes
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM clients WHERE clients.id = pattern_hashes.client_id AND clients.lawyer_id = auth.uid()));

-- Cross-case pattern match view (anonymized - no personal data)
CREATE TABLE public.shadow_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pattern_hash_a uuid NOT NULL REFERENCES public.pattern_hashes(id),
  pattern_hash_b uuid NOT NULL REFERENCES public.pattern_hashes(id),
  match_score double precision NOT NULL DEFAULT 0,
  match_dimensions jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.shadow_matches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Lawyers see own shadow matches" ON public.shadow_matches
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM pattern_hashes ph JOIN clients c ON c.id = ph.client_id WHERE ph.id = shadow_matches.pattern_hash_a AND c.lawyer_id = auth.uid())
    OR EXISTS (SELECT 1 FROM pattern_hashes ph JOIN clients c ON c.id = ph.client_id WHERE ph.id = shadow_matches.pattern_hash_b AND c.lawyer_id = auth.uid())
  );

-- Enable realtime for shadow_matches alerts
ALTER PUBLICATION supabase_realtime ADD TABLE public.shadow_matches;
