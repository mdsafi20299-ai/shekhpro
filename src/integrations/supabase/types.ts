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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      account_transactions: {
        Row: {
          amount: number
          balance: number
          created_at: string
          id: string
          kind: string
          note: string | null
          reward_day: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance: number
          created_at?: string
          id?: string
          kind: string
          note?: string | null
          reward_day?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          balance?: number
          created_at?: string
          id?: string
          kind?: string
          note?: string | null
          reward_day?: string | null
          user_id?: string
        }
        Relationships: []
      }
      account_trials: {
        Row: {
          created_at: string
          expires_at: string | null
          kind: string
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          kind: string
          started_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          kind?: string
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      account_wallets: {
        Row: {
          balance: number
          last_claim_day: string | null
          streak: number
          total_received: number
          total_used: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          last_claim_day?: string | null
          streak?: number
          total_received?: number
          total_used?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          last_claim_day?: string | null
          streak?: number
          total_received?: number
          total_used?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      credit_transactions: {
        Row: {
          amount: number
          balance: number
          created_at: string
          id: string
          kind: string
          license_id: string
          request_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance: number
          created_at?: string
          id?: string
          kind: string
          license_id: string
          request_id: string
        }
        Update: {
          amount?: number
          balance?: number
          created_at?: string
          id?: string
          kind?: string
          license_id?: string
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_transactions_license_id_fkey"
            columns: ["license_id"]
            isOneToOne: false
            referencedRelation: "licenses"
            referencedColumns: ["id"]
          },
        ]
      }
      extension_ai_jobs: {
        Row: {
          charged: number
          completed_at: string | null
          created_at: string
          error: string | null
          expires_at: string
          id: string
          license_id: string
          prompt: string
          response: string | null
          status: string
          summary: string | null
          task: string
          transaction_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          charged?: number
          completed_at?: string | null
          created_at?: string
          error?: string | null
          expires_at?: string
          id: string
          license_id: string
          prompt: string
          response?: string | null
          status?: string
          summary?: string | null
          task: string
          transaction_id?: string | null
          user_id?: string | null
        }
        Update: {
          charged?: number
          completed_at?: string | null
          created_at?: string
          error?: string | null
          expires_at?: string
          id?: string
          license_id?: string
          prompt?: string
          response?: string | null
          status?: string
          summary?: string | null
          task?: string
          transaction_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "extension_ai_jobs_license_id_fkey"
            columns: ["license_id"]
            isOneToOne: false
            referencedRelation: "licenses"
            referencedColumns: ["id"]
          },
        ]
      }
      extension_prompt_summaries: {
        Row: {
          created_at: string
          license_id: string
          prompt_hash: string
          request_id: string
          status: string
          summary: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          license_id: string
          prompt_hash: string
          request_id: string
          status?: string
          summary?: string | null
        }
        Update: {
          created_at?: string
          license_id?: string
          prompt_hash?: string
          request_id?: string
          status?: string
          summary?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "extension_prompt_summaries_license_id_fkey"
            columns: ["license_id"]
            isOneToOne: false
            referencedRelation: "licenses"
            referencedColumns: ["id"]
          },
        ]
      }
      extension_versions: {
        Row: {
          created_at: string
          download_path: string
          id: string
          published: boolean
          release_notes: string
          version: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          download_path: string
          id?: string
          published?: boolean
          release_notes?: string
          version: string
        }
        Update: {
          created_at?: string
          download_path?: string
          id?: string
          published?: boolean
          release_notes?: string
          version?: string
        }
        Relationships: []
      }
      licenses: {
        Row: {
          activated_at: string | null
          claimed_at: string | null
          code_hash: string
          code_label: string
          created_at: string
          credits: number
          device_browser: string | null
          device_hash: string | null
          device_name: string | null
          device_platform: string | null
          id: string
          initial_credits: number
          last_active_at: string | null
          owner_user_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          claimed_at?: string | null
          code_hash: string
          code_label: string
          created_at?: string
          credits?: number
          device_browser?: string | null
          device_hash?: string | null
          device_name?: string | null
          device_platform?: string | null
          id?: string
          initial_credits?: number
          last_active_at?: string | null
          owner_user_id?: string | null
          status?: string
        }
        Update: {
          activated_at?: string | null
          claimed_at?: string | null
          code_hash?: string
          code_label?: string
          created_at?: string
          credits?: number
          device_browser?: string | null
          device_hash?: string | null
          device_name?: string | null
          device_platform?: string | null
          id?: string
          initial_credits?: number
          last_active_at?: string | null
          owner_user_id?: string | null
          status?: string
        }
        Relationships: []
      }
      payment_requests: {
        Row: {
          admin_note: string | null
          amount_bdt: number
          created_at: string
          credits: number
          id: string
          method: string
          pack_label: string
          reviewed_at: string | null
          reviewed_by: string | null
          sender_number: string
          status: string
          trx_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount_bdt: number
          created_at?: string
          credits: number
          id?: string
          method: string
          pack_label: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          sender_number: string
          status?: string
          trx_id: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          amount_bdt?: number
          created_at?: string
          credits?: number
          id?: string
          method?: string
          pack_label?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          sender_number?: string
          status?: string
          trx_id?: string
          user_id?: string
        }
        Relationships: []
      }
      portal_prompt_jobs: {
        Row: {
          charged: number
          completed_at: string | null
          created_at: string
          error: string | null
          id: string
          prompt: string
          response: string | null
          status: string
          summary: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          charged?: number
          completed_at?: string | null
          created_at?: string
          error?: string | null
          id: string
          prompt: string
          response?: string | null
          status?: string
          summary?: string | null
          user_id: string
        }
        Update: {
          charged?: number
          completed_at?: string | null
          created_at?: string
          error?: string | null
          id?: string
          prompt?: string
          response?: string | null
          status?: string
          summary?: string | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          referral_code: string | null
          referred_by: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          referral_code?: string | null
          referred_by?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          referral_code?: string | null
          referred_by?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      prompt_history: {
        Row: {
          created_at: string
          id: string
          request_id: string | null
          source: string
          summary: string | null
          text: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          request_id?: string | null
          source?: string
          summary?: string | null
          text: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          request_id?: string | null
          source?: string
          summary?: string | null
          text?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: string
          user_id: string
        }
        Update: {
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      shekh_account_sync: { Args: Record<PropertyKey, never>; Returns: Json }
      shekh_activate: {
        Args: { p_code_hash: string; p_device_hash: string }
        Returns: Json
      }
      shekh_admin_grant_credit: {
        Args: { p_amount: number; p_note?: string; p_target: string }
        Returns: Json
      }
      shekh_admin_record_payment: {
        Args: {
          p_amount_bdt: number
          p_credits: number
          p_method: string
          p_note?: string
          p_sender: string
          p_target: string
          p_trx_id: string
        }
        Returns: Json
      }
      shekh_admin_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          balance: number
          created_at: string
          email: string
          full_name: string
          user_id: string
        }[]
      }
      shekh_ai_begin: {
        Args: {
          p_device_hash: string
          p_job_id: string
          p_prompt: string
          p_task: string
        }
        Returns: Json
      }
      shekh_ai_finish: {
        Args: {
          p_device_hash: string
          p_error?: string
          p_job_id: string
          p_response?: string
          p_status: string
        }
        Returns: Json
      }
      shekh_apply_referral: { Args: { p_code: string }; Returns: Json }
      shekh_claim_daily: { Args: Record<PropertyKey, never>; Returns: Json }
      shekh_claim_license: { Args: { p_code_hash: string }; Returns: Json }
      shekh_create_my_key: {
        Args: { p_code_hash: string; p_label: string }
        Returns: Json
      }
      shekh_is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      shekh_portal_begin: {
        Args: { p_id: string; p_prompt: string }
        Returns: Json
      }
      shekh_portal_finish: {
        Args: {
          p_error?: string
          p_id: string
          p_response: string
          p_user: string
        }
        Returns: undefined
      }
      shekh_prepare:
        | {
            Args: { p_device_hash: string; p_request_id: string }
            Returns: Json
          }
        | {
            Args: {
              p_device_hash: string
              p_request_id: string
              p_text?: string
            }
            Returns: Json
          }
      shekh_release_device: { Args: { p_license_id: string }; Returns: Json }
      shekh_review_payment: {
        Args: { p_approve: boolean; p_note?: string; p_request_id: string }
        Returns: Json
      }
      shekh_start_trial: { Args: Record<PropertyKey, never>; Returns: Json }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
