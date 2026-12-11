export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      concept_sources: {
        Row: {
          concept_id: string;
          id: string;
          idea_id: string | null;
          project_id: string | null;
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          concept_id: string;
          id?: string;
          idea_id?: string | null;
          project_id?: string | null;
          workspace_id: string;
        };
        Update: {
          concept_id?: string;
          id?: string;
          idea_id?: string | null;
          project_id?: string | null;
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "concept_sources_workspace_id_concept_id_fkey";
            columns: ["workspace_id", "concept_id"];
            isOneToOne: false;
            referencedRelation: "concepts";
            referencedColumns: ["workspace_id", "id"];
          },
          {
            foreignKeyName: "concept_sources_workspace_id_idea_id_fkey";
            columns: ["workspace_id", "idea_id"];
            isOneToOne: false;
            referencedRelation: "ideas";
            referencedColumns: ["workspace_id", "id"];
          },
          {
            foreignKeyName: "concept_sources_workspace_id_project_id_fkey";
            columns: ["workspace_id", "project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["workspace_id", "id"];
          },
        ];
      };
      concepts: {
        Row: {
          audience: string;
          claim_flags: NonNullable<Json>;
          created_at: string;
          decided_at: string | null;
          decided_by: string | null;
          generation_run_id: string;
          hook: string;
          id: string;
          nature: string;
          outputs: NonNullable<Json>;
          premise: string;
          primary_output: string;
          quality_flags: NonNullable<Json>;
          series: string | null;
          social_format: string | null;
          state: string;
          title: string;
          updated_at: string;
          visual_direction: string;
          why_it_matters: string;
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          audience: string;
          claim_flags?: NonNullable<Json>;
          created_at?: string;
          decided_at?: string | null;
          decided_by?: string | null;
          generation_run_id: string;
          hook: string;
          id?: string;
          nature: string;
          outputs: NonNullable<Json>;
          premise: string;
          primary_output: string;
          quality_flags?: NonNullable<Json>;
          series?: string | null;
          social_format?: string | null;
          state?: string;
          title: string;
          updated_at?: string;
          visual_direction: string;
          why_it_matters: string;
          workspace_id: string;
        };
        Update: {
          audience?: string;
          claim_flags?: NonNullable<Json>;
          created_at?: string;
          decided_at?: string | null;
          decided_by?: string | null;
          generation_run_id?: string;
          hook?: string;
          id?: string;
          nature?: string;
          outputs?: NonNullable<Json>;
          premise?: string;
          primary_output?: string;
          quality_flags?: NonNullable<Json>;
          series?: string | null;
          social_format?: string | null;
          state?: string;
          title?: string;
          updated_at?: string;
          visual_direction?: string;
          why_it_matters?: string;
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "concepts_workspace_id_generation_run_id_fkey";
            columns: ["workspace_id", "generation_run_id"];
            isOneToOne: false;
            referencedRelation: "generation_runs";
            referencedColumns: ["workspace_id", "id"];
          },
        ];
      };
      feedback: {
        Row: {
          concept_id: string | null;
          created_at: string;
          created_by: string | null;
          decision: string;
          id: string;
          idea_id: string | null;
          note: string | null;
          reasons: string[];
          suggest_as_rule: boolean;
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          concept_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          decision: string;
          id?: string;
          idea_id?: string | null;
          note?: string | null;
          reasons?: string[];
          suggest_as_rule?: boolean;
          workspace_id: string;
        };
        Update: {
          concept_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          decision?: string;
          id?: string;
          idea_id?: string | null;
          note?: string | null;
          reasons?: string[];
          suggest_as_rule?: boolean;
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "feedback_workspace_id_concept_id_fkey";
            columns: ["workspace_id", "concept_id"];
            isOneToOne: false;
            referencedRelation: "concepts";
            referencedColumns: ["workspace_id", "id"];
          },
          {
            foreignKeyName: "feedback_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "feedback_workspace_id_idea_id_fkey";
            columns: ["workspace_id", "idea_id"];
            isOneToOne: false;
            referencedRelation: "ideas";
            referencedColumns: ["workspace_id", "id"];
          },
        ];
      };
      generation_runs: {
        Row: {
          context_manifest: NonNullable<Json>;
          created_at: string;
          error_summary: string | null;
          finished_at: string | null;
          id: string;
          idempotency_key: string;
          model: string;
          prompt_version: string;
          provider: string;
          request: NonNullable<Json>;
          started_by: string | null;
          state: string;
          task: string;
          usage: Json | null;
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          context_manifest?: NonNullable<Json>;
          created_at?: string;
          error_summary?: string | null;
          finished_at?: string | null;
          id?: string;
          idempotency_key: string;
          model: string;
          prompt_version: string;
          provider: string;
          request?: NonNullable<Json>;
          started_by?: string | null;
          state?: string;
          task: string;
          usage?: Json | null;
          workspace_id: string;
        };
        Update: {
          context_manifest?: NonNullable<Json>;
          created_at?: string;
          error_summary?: string | null;
          finished_at?: string | null;
          id?: string;
          idempotency_key?: string;
          model?: string;
          prompt_version?: string;
          provider?: string;
          request?: NonNullable<Json>;
          started_by?: string | null;
          state?: string;
          task?: string;
          usage?: Json | null;
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "generation_runs_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
      idea_tags: {
        Row: {
          created_at: string;
          idea_id: string;
          tag_id: string;
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          idea_id: string;
          tag_id: string;
          workspace_id: string;
        };
        Update: {
          created_at?: string;
          idea_id?: string;
          tag_id?: string;
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "idea_tags_workspace_id_idea_id_fkey";
            columns: ["workspace_id", "idea_id"];
            isOneToOne: false;
            referencedRelation: "ideas";
            referencedColumns: ["workspace_id", "id"];
          },
          {
            foreignKeyName: "idea_tags_workspace_id_tag_id_fkey";
            columns: ["workspace_id", "tag_id"];
            isOneToOne: false;
            referencedRelation: "tags";
            referencedColumns: ["workspace_id", "id"];
          },
        ];
      };
      ideas: {
        Row: {
          created_at: string;
          created_by: string | null;
          id: string;
          origin: string;
          project_id: string | null;
          raw_text: string;
          search: unknown;
          source_url: string | null;
          state: string;
          updated_at: string;
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          origin?: string;
          project_id?: string | null;
          raw_text: string;
          search?: never;
          source_url?: string | null;
          state?: string;
          updated_at?: string;
          workspace_id: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          origin?: string;
          project_id?: string | null;
          raw_text?: string;
          search?: never;
          source_url?: string | null;
          state?: string;
          updated_at?: string;
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ideas_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ideas_workspace_id_project_id_fkey";
            columns: ["workspace_id", "project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["workspace_id", "id"];
          },
        ];
      };
      projects: {
        Row: {
          created_at: string;
          created_by: string | null;
          disclosure: string;
          id: string;
          kind: string;
          links: string[];
          released_on: string | null;
          stage: string;
          started_on: string | null;
          summary: string | null;
          title: string;
          updated_at: string;
          verified_facts: string[];
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          disclosure?: string;
          id?: string;
          kind?: string;
          links?: string[];
          released_on?: string | null;
          stage?: string;
          started_on?: string | null;
          summary?: string | null;
          title: string;
          updated_at?: string;
          verified_facts?: string[];
          workspace_id: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          disclosure?: string;
          id?: string;
          kind?: string;
          links?: string[];
          released_on?: string | null;
          stage?: string;
          started_on?: string | null;
          summary?: string | null;
          title?: string;
          updated_at?: string;
          verified_facts?: string[];
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "projects_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
      rider_entries: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          id: string;
          kind: string;
          position: number;
          title: string;
          updated_at: string;
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          kind?: string;
          position?: number;
          title: string;
          updated_at?: string;
          workspace_id: string;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          kind?: string;
          position?: number;
          title?: string;
          updated_at?: string;
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "rider_entries_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
      rider_entry_versions: {
        Row: {
          body: string;
          created_at: string;
          created_by: string | null;
          entry_id: string;
          id: string;
          note: string | null;
          status: string;
          version_number: number;
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          created_by?: string | null;
          entry_id: string;
          id?: string;
          note?: string | null;
          status?: string;
          version_number?: number;
          workspace_id: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          created_by?: string | null;
          entry_id?: string;
          id?: string;
          note?: string | null;
          status?: string;
          version_number?: number;
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "rider_entry_versions_workspace_id_entry_id_fkey";
            columns: ["workspace_id", "entry_id"];
            isOneToOne: false;
            referencedRelation: "rider_entries";
            referencedColumns: ["workspace_id", "id"];
          },
        ];
      };
      tags: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          workspace_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tags_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
      workspace_invitations: {
        Row: {
          accepted_at: string | null;
          accepted_by: string | null;
          created_at: string;
          email: string;
          id: string;
          invited_by: string | null;
          role: string;
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          email: string;
          id?: string;
          invited_by?: string | null;
          role?: string;
          workspace_id: string;
        };
        Update: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          email?: string;
          id?: string;
          invited_by?: string | null;
          role?: string;
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workspace_invitations_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
      workspace_members: {
        Row: {
          added_by: string | null;
          created_at: string;
          email: string;
          role: string;
          user_id: string;
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          added_by?: string | null;
          created_at?: string;
          email: string;
          role: string;
          user_id: string;
          workspace_id: string;
        };
        Update: {
          added_by?: string | null;
          created_at?: string;
          email?: string;
          role?: string;
          user_id?: string;
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workspace_members_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
      workspaces: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          owner_id: string;
          settings: NonNullable<Json>;
          timezone: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name?: string;
          owner_id: string;
          settings?: NonNullable<Json>;
          timezone?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          owner_id?: string;
          settings?: NonNullable<Json>;
          timezone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_invitations: { Args: Record<PropertyKey, never>; Returns: number };
      has_any_membership: { Args: Record<PropertyKey, never>; Returns: boolean };
      hook_before_user_created: { Args: { event: Json }; Returns: Json };
      is_workspace_member: { Args: { target_workspace: string }; Returns: boolean };
      is_workspace_owner: { Args: { target_workspace: string }; Returns: boolean };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
