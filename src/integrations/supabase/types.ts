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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      appointment_requests: {
        Row: {
          created_at: string
          id: string
          message: string | null
          name: string
          notes: string | null
          page: string | null
          phone: string
          preferred_date: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message?: string | null
          name: string
          notes?: string | null
          page?: string | null
          phone: string
          preferred_date?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string | null
          name?: string
          notes?: string | null
          page?: string | null
          phone?: string
          preferred_date?: string | null
          status?: string
        }
        Relationships: []
      }
      appointments: {
        Row: {
          appointment_date: string | null
          appointment_time: string | null
          chamber: string | null
          created_at: string
          fee: number | null
          id: string
          notes: string | null
          patient_name: string
          phone: string | null
          status: string
          visit_type: string
        }
        ComputedFields: never
        Insert: {
          appointment_date?: string | null
          appointment_time?: string | null
          chamber?: string | null
          created_at?: string
          fee?: number | null
          id?: string
          notes?: string | null
          patient_name: string
          phone?: string | null
          status?: string
          visit_type?: string
        }
        Update: {
          appointment_date?: string | null
          appointment_time?: string | null
          chamber?: string | null
          created_at?: string
          fee?: number | null
          id?: string
          notes?: string | null
          patient_name?: string
          phone?: string | null
          status?: string
          visit_type?: string
        }
        Relationships: []
      }
      blog_posts: {
        Row: {
          body_bn: string
          body_en: string
          cover_image: string | null
          created_at: string
          excerpt_bn: string
          excerpt_en: string
          gallery_images: string[]
          id: string
          published: boolean
          published_at: string
          slug: string
          title_bn: string
          title_en: string
          updated_at: string
          youtube_url: string | null
        }
        ComputedFields: never
        Insert: {
          body_bn?: string
          body_en?: string
          cover_image?: string | null
          created_at?: string
          excerpt_bn?: string
          excerpt_en?: string
          gallery_images?: string[]
          id?: string
          published?: boolean
          published_at?: string
          slug: string
          title_bn?: string
          title_en?: string
          updated_at?: string
          youtube_url?: string | null
        }
        Update: {
          body_bn?: string
          body_en?: string
          cover_image?: string | null
          created_at?: string
          excerpt_bn?: string
          excerpt_en?: string
          gallery_images?: string[]
          id?: string
          published?: boolean
          published_at?: string
          slug?: string
          title_bn?: string
          title_en?: string
          updated_at?: string
          youtube_url?: string | null
        }
        Relationships: []
      }
      invoices: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          discount: number
          due_date: string | null
          id: string
          invoice_no: string
          issue_date: string
          notes: string | null
          paid_date: string | null
          patient_name: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          description?: string | null
          discount?: number
          due_date?: string | null
          id?: string
          invoice_no: string
          issue_date?: string
          notes?: string | null
          paid_date?: string | null
          patient_name: string
          status?: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          discount?: number
          due_date?: string | null
          id?: string
          invoice_no?: string
          issue_date?: string
          notes?: string | null
          paid_date?: string | null
          patient_name?: string
          status?: string
        }
        Relationships: []
      }
      patients: {
        Row: {
          address: string | null
          age: number | null
          created_at: string
          diet_plan: string | null
          email: string | null
          gender: string | null
          health_condition: string | null
          height_cm: number | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          age?: number | null
          created_at?: string
          diet_plan?: string | null
          email?: string | null
          gender?: string | null
          health_condition?: string | null
          height_cm?: number | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          weight_kg?: number | null
        }
        Update: {
          address?: string | null
          age?: number | null
          created_at?: string
          diet_plan?: string | null
          email?: string | null
          gender?: string | null
          health_condition?: string | null
          height_cm?: number | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          weight_kg?: number | null
        }
        Relationships: []
      }
      site_content: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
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
      website_pictures: {
        Row: {
          content_type: string
          created_at: string
          data_base64: string
          name: string
        }
        ComputedFields: never
        Insert: {
          content_type?: string
          created_at?: string
          data_base64: string
          name: string
        }
        Update: {
          content_type?: string
          created_at?: string
          data_base64?: string
          name?: string
        }
        Relationships: []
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
      app_role: "admin"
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
      app_role: ["admin"],
    },
  },
} as const
