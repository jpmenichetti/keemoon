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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      bits: {
        Row: {
          completed_at: string | null
          content: string | null
          day_label: string | null
          id: string
          objective: string | null
          plan_id: string
          position: number
          practice_format: Database["public"]["Enums"]["practice_format"] | null
          presented_at: string | null
          reference_answer: string | null
          research_window_months: number | null
          status: Database["public"]["Enums"]["bit_status"]
          title: string
          type: Database["public"]["Enums"]["bit_type"]
          week_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          content?: string | null
          day_label?: string | null
          id?: string
          objective?: string | null
          plan_id: string
          position: number
          practice_format?:
            | Database["public"]["Enums"]["practice_format"]
            | null
          presented_at?: string | null
          reference_answer?: string | null
          research_window_months?: number | null
          status?: Database["public"]["Enums"]["bit_status"]
          title: string
          type?: Database["public"]["Enums"]["bit_type"]
          week_id: string
        }
        Update: {
          completed_at?: string | null
          content?: string | null
          day_label?: string | null
          id?: string
          objective?: string | null
          plan_id?: string
          position?: number
          practice_format?:
            | Database["public"]["Enums"]["practice_format"]
            | null
          presented_at?: string | null
          reference_answer?: string | null
          research_window_months?: number | null
          status?: Database["public"]["Enums"]["bit_status"]
          title?: string
          type?: Database["public"]["Enums"]["bit_type"]
          week_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bits_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bits_week_id_fkey"
            columns: ["week_id"]
            isOneToOne: false
            referencedRelation: "weeks"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_posts: {
        Row: {
          author_name: string | null
          content: string
          created_at: string
          hidden: boolean
          id: string
          language: string
          owner_id: string
          slug: string
          source_plan_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string | null
          content: string
          created_at?: string
          hidden?: boolean
          id?: string
          language?: string
          owner_id?: string
          slug: string
          source_plan_id: string
          title: string
        }
        Update: {
          author_name?: string | null
          content?: string
          created_at?: string
          hidden?: boolean
          id?: string
          language?: string
          owner_id?: string
          slug?: string
          source_plan_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "blog_posts_source_plan_id_fkey"
            columns: ["source_plan_id"]
            isOneToOne: true
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      invites: {
        Row: {
          created_at: string
          email: string
          id: string
          invited_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          invited_by?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          invited_by?: string | null
        }
        Relationships: []
      }
      mcp_keys: {
        Row: {
          created_at: string
          key_hash: string
          last_used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key_hash: string
          last_used_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          key_hash?: string
          last_used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      notes: {
        Row: {
          bit_id: string
          claude_response: string | null
          covered_later_by: string | null
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["note_kind"]
          text: string
        }
        ComputedFields: never
        Insert: {
          bit_id: string
          claude_response?: string | null
          covered_later_by?: string | null
          created_at?: string
          id?: string
          kind: Database["public"]["Enums"]["note_kind"]
          text: string
        }
        Update: {
          bit_id?: string
          claude_response?: string | null
          covered_later_by?: string | null
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["note_kind"]
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "notes_bit_id_fkey"
            columns: ["bit_id"]
            isOneToOne: false
            referencedRelation: "bits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_covered_later_by_fkey"
            columns: ["covered_later_by"]
            isOneToOne: false
            referencedRelation: "bits"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_likes: {
        Row: {
          created_at: string
          shared_plan_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          shared_plan_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          shared_plan_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_likes_shared_plan_id_fkey"
            columns: ["shared_plan_id"]
            isOneToOne: false
            referencedRelation: "shared_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          article: string | null
          article_title: string | null
          article_updated_at: string | null
          completed_at: string | null
          created_at: string
          end_date: string | null
          final_review: string | null
          goal: string | null
          highlights: string[] | null
          id: string
          is_demo: boolean
          language: string
          research_window_months: number | null
          source_shared_plan_id: string | null
          start_date: string | null
          status: Database["public"]["Enums"]["plan_status"]
          topic: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          article?: string | null
          article_title?: string | null
          article_updated_at?: string | null
          completed_at?: string | null
          created_at?: string
          end_date?: string | null
          final_review?: string | null
          goal?: string | null
          highlights?: string[] | null
          id?: string
          is_demo?: boolean
          language?: string
          research_window_months?: number | null
          source_shared_plan_id?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["plan_status"]
          topic: string
          user_id?: string
        }
        Update: {
          article?: string | null
          article_title?: string | null
          article_updated_at?: string | null
          completed_at?: string | null
          created_at?: string
          end_date?: string | null
          final_review?: string | null
          goal?: string | null
          highlights?: string[] | null
          id?: string
          is_demo?: boolean
          language?: string
          research_window_months?: number | null
          source_shared_plan_id?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["plan_status"]
          topic?: string
          user_id?: string
        }
        Relationships: []
      }
      rules: {
        Row: {
          content: string
          key: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          key: string
          title: string
          updated_at?: string
        }
        Update: {
          content?: string
          key?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      settings: {
        Row: {
          daily_run_time: string | null
          default_research_window_months: number
          timezone: string | null
          ui_language: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          daily_run_time?: string | null
          default_research_window_months?: number
          timezone?: string | null
          ui_language?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          daily_run_time?: string | null
          default_research_window_months?: number
          timezone?: string | null
          ui_language?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      shared_plans: {
        Row: {
          created_at: string
          goal: string | null
          hidden: boolean
          highlights: string[] | null
          id: string
          language: string
          outline: NonNullable<Json>
          owner_id: string
          research_window_months: number | null
          source_plan_id: string | null
          topic: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          goal?: string | null
          hidden?: boolean
          highlights?: string[] | null
          id?: string
          language?: string
          outline?: NonNullable<Json>
          owner_id: string
          research_window_months?: number | null
          source_plan_id?: string | null
          topic: string
        }
        Update: {
          created_at?: string
          goal?: string | null
          hidden?: boolean
          highlights?: string[] | null
          id?: string
          language?: string
          outline?: NonNullable<Json>
          owner_id?: string
          research_window_months?: number | null
          source_plan_id?: string | null
          topic?: string
        }
        Relationships: []
      }
      sources: {
        Row: {
          bit_id: string
          id: string
          published_date: string | null
          publisher: string | null
          title: string
          url: string | null
          why_it_matters: string | null
        }
        ComputedFields: never
        Insert: {
          bit_id: string
          id?: string
          published_date?: string | null
          publisher?: string | null
          title: string
          url?: string | null
          why_it_matters?: string | null
        }
        Update: {
          bit_id?: string
          id?: string
          published_date?: string | null
          publisher?: string | null
          title?: string
          url?: string | null
          why_it_matters?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sources_bit_id_fkey"
            columns: ["bit_id"]
            isOneToOne: false
            referencedRelation: "bits"
            referencedColumns: ["id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          created_at: string
          id: string
          text: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          text: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          text?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      weeks: {
        Row: {
          goal: string | null
          id: string
          number: number
          plan_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          goal?: string | null
          id?: string
          number: number
          plan_id: string
          title: string
        }
        Update: {
          goal?: string | null
          id?: string
          number?: number
          plan_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "weeks_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      activate_queued_plan: { Args: { _user_id: string }; Returns: Json }
      blog_hidden_posts: { Args: Record<PropertyKey, never>; Returns: Json }
      blog_post_public: { Args: { _slug: string }; Returns: Json }
      blog_posts_public: {
        Args: { _language?: string; _limit?: number; _offset?: number }
        Returns: Json
      }
      explore_plan: { Args: { _id: string }; Returns: Json }
      explore_plans: { Args: Record<PropertyKey, never>; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_invited: { Args: Record<PropertyKey, never>; Returns: boolean }
      my_shared_plans: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          source_plan_id: string
        }[]
      }
      owns_bit: { Args: { _bit_id: string }; Returns: boolean }
      owns_plan: { Args: { _plan_id: string }; Returns: boolean }
      plan_lifecycle: {
        Args: { _action: string; _args?: Json; _user_id: string }
        Returns: Json
      }
      set_blog_post_hidden: {
        Args: { _hidden: boolean; _slug: string }
        Returns: undefined
      }
      set_shared_plan_hidden: {
        Args: { _hidden: boolean; _id: string }
        Returns: undefined
      }
      share_plan: {
        Args: {
          _goal: string
          _highlights: string[]
          _outline: Json
          _plan_id: string
          _topic: string
        }
        Returns: string
      }
      shared_plan_card: {
        Args: {
          _uid: string
          s: Omit<
            Database["public"]["Tables"]["shared_plans"]["Row"],
            Database["public"]["Tables"]["shared_plans"]["ComputedFields"]
          >
        }
        Returns: Json
      }
      unshare_plan: { Args: { _id: string }; Returns: undefined }
      valid_plan_highlights: { Args: { items: string[] }; Returns: boolean }
    }
    Enums: {
      app_role: "owner" | "member"
      bit_status: "pending" | "presented" | "done" | "skipped"
      bit_type: "concept" | "research" | "practice" | "review"
      note_kind:
        | "question"
        | "answer"
        | "practice_attempt"
        | "quick_check_answer"
        | "takeaway"
      plan_status:
        | "draft"
        | "active"
        | "completed"
        | "abandoned"
        | "queued"
        | "paused"
      practice_format: "question" | "reflection" | "challenge"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["owner", "member"],
      bit_status: ["pending", "presented", "done", "skipped"],
      bit_type: ["concept", "research", "practice", "review"],
      note_kind: [
        "question",
        "answer",
        "practice_attempt",
        "quick_check_answer",
        "takeaway",
      ],
      plan_status: [
        "draft",
        "active",
        "completed",
        "abandoned",
        "queued",
        "paused",
      ],
      practice_format: ["question", "reflection", "challenge"],
    },
  },
} as const
