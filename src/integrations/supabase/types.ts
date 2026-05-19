export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      helper_profiles: {
        Row: {
          availability_status: string;
          company: string | null;
          created_at: string;
          help_offered: string[] | null;
          id: string;
          industry: string | null;
          job_title: string | null;
          profile_complete: boolean;
          profile_id: string;
          updated_at: string;
          verified_status: boolean;
          weekly_request_limit: number;
        };
        Insert: {
          availability_status?: string;
          company?: string | null;
          created_at?: string;
          help_offered?: string[] | null;
          id?: string;
          industry?: string | null;
          job_title?: string | null;
          profile_complete?: boolean;
          profile_id: string;
          updated_at?: string;
          verified_status?: boolean;
          weekly_request_limit?: number;
        };
        Update: {
          availability_status?: string;
          company?: string | null;
          created_at?: string;
          help_offered?: string[] | null;
          id?: string;
          industry?: string | null;
          job_title?: string | null;
          profile_complete?: boolean;
          profile_id?: string;
          updated_at?: string;
          verified_status?: boolean;
          weekly_request_limit?: number;
        };
        Relationships: [
          {
            foreignKeyName: "helper_profiles_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          auth_user_id: string;
          created_at: string;
          email: string;
          full_name: string | null;
          id: string;
          linkedin_url: string | null;
          location: string | null;
          updated_at: string;
          user_type: string;
        };
        Insert: {
          auth_user_id: string;
          created_at?: string;
          email: string;
          full_name?: string | null;
          id?: string;
          linkedin_url?: string | null;
          location?: string | null;
          updated_at?: string;
          user_type: string;
        };
        Update: {
          auth_user_id?: string;
          created_at?: string;
          email?: string;
          full_name?: string | null;
          id?: string;
          linkedin_url?: string | null;
          location?: string | null;
          updated_at?: string;
          user_type?: string;
        };
        Relationships: [];
      };
      requests: {
        Row: {
          created_at: string;
          cv_link: string | null;
          fit_reason: string | null;
          helper_profile_id: string;
          id: string;
          interest_reason: string | null;
          message: string | null;
          request_type: string;
          seeker_profile_id: string;
          specific_help: string | null;
          status: string;
          target_company: string | null;
          target_role: string | null;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          cv_link?: string | null;
          fit_reason?: string | null;
          helper_profile_id: string;
          id?: string;
          interest_reason?: string | null;
          message?: string | null;
          request_type: string;
          seeker_profile_id: string;
          specific_help?: string | null;
          status?: string;
          target_company?: string | null;
          target_role?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          cv_link?: string | null;
          fit_reason?: string | null;
          helper_profile_id?: string;
          id?: string;
          interest_reason?: string | null;
          message?: string | null;
          request_type?: string;
          seeker_profile_id?: string;
          specific_help?: string | null;
          status?: string;
          target_company?: string | null;
          target_role?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "requests_helper_profile_id_fkey";
            columns: ["helper_profile_id"];
            isOneToOne: false;
            referencedRelation: "helper_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "requests_seeker_profile_id_fkey";
            columns: ["seeker_profile_id"];
            isOneToOne: false;
            referencedRelation: "seeker_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      seeker_profiles: {
        Row: {
          created_at: string;
          cv_url: string | null;
          degree: string | null;
          graduation_year: number | null;
          help_needed: string[] | null;
          id: string;
          profile_complete: boolean;
          profile_id: string;
          skills: string[] | null;
          target_industry: string | null;
          target_role: string | null;
          university: string | null;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          cv_url?: string | null;
          degree?: string | null;
          graduation_year?: number | null;
          help_needed?: string[] | null;
          id?: string;
          profile_complete?: boolean;
          profile_id: string;
          skills?: string[] | null;
          target_industry?: string | null;
          target_role?: string | null;
          university?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          cv_url?: string | null;
          degree?: string | null;
          graduation_year?: number | null;
          help_needed?: string[] | null;
          id?: string;
          profile_complete?: boolean;
          profile_id?: string;
          skills?: string[] | null;
          target_industry?: string | null;
          target_role?: string | null;
          university?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "seeker_profiles_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      helper_browse_profiles: {
        Row: {
          availability_status: string;
          company: string | null;
          full_name: string | null;
          help_offered: string[] | null;
          helper_profile_id: string;
          industry: string | null;
          job_title: string | null;
          linkedin_url: string | null;
          location: string | null;
          profile_complete: boolean;
          verified_status: boolean;
          weekly_request_limit: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      current_helper_profile_id: { Args: never; Returns: string };
      current_profile_id: { Args: never; Returns: string };
      current_seeker_profile_id: { Args: never; Returns: string };
      helper_recent_request_count: {
        Args: { p_helper_profile_id: string };
        Returns: number;
      };
      update_request_status: {
        Args: { p_request_id: string; p_status: string };
        Returns: {
          created_at: string;
          cv_link: string | null;
          fit_reason: string | null;
          helper_profile_id: string;
          id: string;
          interest_reason: string | null;
          message: string | null;
          request_type: string;
          seeker_profile_id: string;
          specific_help: string | null;
          status: string;
          target_company: string | null;
          target_role: string | null;
          updated_at: string;
        };
      };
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
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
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
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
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
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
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
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
