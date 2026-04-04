export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string
          client_id: string
          created_at: string | null
          id: string
          merkle_hash: string
          metadata: Json | null
          parent_hash: string | null
          user_id: string
        }
        Insert: {
          action: string
          client_id: string
          created_at?: string | null
          id?: string
          merkle_hash: string
          metadata?: Json | null
          parent_hash?: string | null
          user_id: string
        }
        Update: {
          action?: string
          client_id?: string
          created_at?: string | null
          id?: string
          merkle_hash?: string
          metadata?: Json | null
          parent_hash?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      case_documents: {
        Row: {
          client_id: string
          created_at: string | null
          doc_type: string
          hash: string
          id: string
          metadata: Json | null
          name: string
        }
        Insert: {
          client_id: string
          created_at?: string | null
          doc_type?: string
          hash: string
          id?: string
          metadata?: Json | null
          name: string
        }
        Update: {
          client_id?: string
          created_at?: string | null
          doc_type?: string
          hash?: string
          id?: string
          metadata?: Json | null
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_documents_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          case_ref: string | null
          created_at: string | null
          did_hash: string
          id: string
          lawyer_id: string
          name: string
          status: string | null
        }
        Insert: {
          case_ref?: string | null
          created_at?: string | null
          did_hash: string
          id?: string
          lawyer_id: string
          name: string
          status?: string | null
        }
        Update: {
          case_ref?: string | null
          created_at?: string | null
          did_hash?: string
          id?: string
          lawyer_id?: string
          name?: string
          status?: string | null
        }
        Relationships: []
      }
      commits: {
        Row: {
          client_id: string
          created_at: string | null
          fragment_count: number | null
          hash: string
          id: string
          message: string | null
          parent_hash: string | null
          session_id: string
        }
        Insert: {
          client_id: string
          created_at?: string | null
          fragment_count?: number | null
          hash: string
          id?: string
          message?: string | null
          parent_hash?: string | null
          session_id: string
        }
        Update: {
          client_id?: string
          created_at?: string | null
          fragment_count?: number | null
          hash?: string
          id?: string
          message?: string | null
          parent_hash?: string | null
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "commits_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commits_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      fragments: {
        Row: {
          client_id: string
          confidence: number | null
          created_at: string | null
          id: string
          label: string | null
          session_id: string
          temporal_anchor: string | null
          type: string
          x: number
          y: number
          z: number
        }
        Insert: {
          client_id: string
          confidence?: number | null
          created_at?: string | null
          id?: string
          label?: string | null
          session_id: string
          temporal_anchor?: string | null
          type: string
          x: number
          y: number
          z: number
        }
        Update: {
          client_id?: string
          confidence?: number | null
          created_at?: string | null
          id?: string
          label?: string | null
          session_id?: string
          temporal_anchor?: string | null
          type?: string
          x?: number
          y?: number
          z?: number
        }
        Relationships: [
          {
            foreignKeyName: "fragments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fragments_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      pattern_hashes: {
        Row: {
          client_id: string
          created_at: string | null
          fragment_count: number | null
          id: string
          pattern_hash: string
          sensory_signature: Json
        }
        Insert: {
          client_id: string
          created_at?: string | null
          fragment_count?: number | null
          id?: string
          pattern_hash: string
          sensory_signature?: Json
        }
        Update: {
          client_id?: string
          created_at?: string | null
          fragment_count?: number | null
          id?: string
          pattern_hash?: string
          sensory_signature?: Json
        }
        Relationships: [
          {
            foreignKeyName: "pattern_hashes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string | null
          full_name: string | null
          id: string
        }
        Insert: {
          created_at?: string | null
          full_name?: string | null
          id: string
        }
        Update: {
          created_at?: string | null
          full_name?: string | null
          id?: string
        }
        Relationships: []
      }
      sessions: {
        Row: {
          client_id: string
          created_at: string | null
          environment_anchors: Json | null
          environment_preset: string | null
          id: string
          incident_type: string | null
          merkle_root: string | null
          scaffold_actor_count: number | null
          scaffold_date_from: string | null
          scaffold_date_to: string | null
          scaffold_place: string | null
          session_number: number
          witness_vault_id: string | null
        }
        Insert: {
          client_id: string
          created_at?: string | null
          environment_anchors?: Json | null
          environment_preset?: string | null
          id?: string
          incident_type?: string | null
          merkle_root?: string | null
          scaffold_actor_count?: number | null
          scaffold_date_from?: string | null
          scaffold_date_to?: string | null
          scaffold_place?: string | null
          session_number: number
          witness_vault_id?: string | null
        }
        Update: {
          client_id?: string
          created_at?: string | null
          environment_anchors?: Json | null
          environment_preset?: string | null
          id?: string
          incident_type?: string | null
          merkle_root?: string | null
          scaffold_actor_count?: number | null
          scaffold_date_from?: string | null
          scaffold_date_to?: string | null
          scaffold_place?: string | null
          session_number?: number
          witness_vault_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sessions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_witness_vault_id_fkey"
            columns: ["witness_vault_id"]
            isOneToOne: false
            referencedRelation: "witness_vaults"
            referencedColumns: ["id"]
          },
        ]
      }
      shadow_matches: {
        Row: {
          created_at: string | null
          id: string
          match_dimensions: Json | null
          match_score: number
          pattern_hash_a: string
          pattern_hash_b: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          match_dimensions?: Json | null
          match_score?: number
          pattern_hash_a: string
          pattern_hash_b: string
        }
        Update: {
          created_at?: string | null
          id?: string
          match_dimensions?: Json | null
          match_score?: number
          pattern_hash_a?: string
          pattern_hash_b?: string
        }
        Relationships: [
          {
            foreignKeyName: "shadow_matches_pattern_hash_a_fkey"
            columns: ["pattern_hash_a"]
            isOneToOne: false
            referencedRelation: "pattern_hashes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shadow_matches_pattern_hash_b_fkey"
            columns: ["pattern_hash_b"]
            isOneToOne: false
            referencedRelation: "pattern_hashes"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      witness_vaults: {
        Row: {
          client_id: string
          created_at: string | null
          did_hash: string
          id: string
          witness_name: string
          witness_type: string
        }
        Insert: {
          client_id: string
          created_at?: string | null
          did_hash: string
          id?: string
          witness_name: string
          witness_type?: string
        }
        Update: {
          client_id?: string
          created_at?: string | null
          did_hash?: string
          id?: string
          witness_name?: string
          witness_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "witness_vaults_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "lawyer" | "survivor"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["lawyer", "survivor"],
    },
  },
} as const
