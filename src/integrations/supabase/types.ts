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
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      cliente_settings: {
        Row: {
          calendario_ativo: boolean | null
          cliente_id: string
          created_at: string | null
          data_vencimento: string | null
          data_vencimento_2: string | null
          inbox_ativo: boolean | null
          tipo_dashboard: string | null
          updated_at: string | null
          url_calendario_editorial: string | null
          url_planilha_investimento: string | null
          valor_contrato: number | null
          webhook_analise_conversa: string | null
          webhook_eventos_trafego: string | null
          webhook_vendas: string | null
          whatsapp_webhook: string | null
        }
        Insert: {
          calendario_ativo?: boolean | null
          cliente_id: string
          created_at?: string | null
          data_vencimento?: string | null
          data_vencimento_2?: string | null
          inbox_ativo?: boolean | null
          tipo_dashboard?: string | null
          updated_at?: string | null
          url_calendario_editorial?: string | null
          url_planilha_investimento?: string | null
          valor_contrato?: number | null
          webhook_analise_conversa?: string | null
          webhook_eventos_trafego?: string | null
          webhook_vendas?: string | null
          whatsapp_webhook?: string | null
        }
        Update: {
          calendario_ativo?: boolean | null
          cliente_id?: string
          created_at?: string | null
          data_vencimento?: string | null
          data_vencimento_2?: string | null
          inbox_ativo?: boolean | null
          tipo_dashboard?: string | null
          updated_at?: string | null
          url_calendario_editorial?: string | null
          url_planilha_investimento?: string | null
          valor_contrato?: number | null
          webhook_analise_conversa?: string | null
          webhook_eventos_trafego?: string | null
          webhook_vendas?: string | null
          whatsapp_webhook?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cliente_settings_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: true
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes: {
        Row: {
          aprovado: boolean | null
          created_at: string | null
          email: string
          id: string
          nome_empresa: string
          observacoes: string | null
          responsavel: string
          site: string | null
          tipo_negocio: string
          updated_at: string | null
          user_id: string | null
          whatsapp: string | null
        }
        Insert: {
          aprovado?: boolean | null
          created_at?: string | null
          email: string
          id?: string
          nome_empresa: string
          observacoes?: string | null
          responsavel: string
          site?: string | null
          tipo_negocio: string
          updated_at?: string | null
          user_id?: string | null
          whatsapp?: string | null
        }
        Update: {
          aprovado?: boolean | null
          created_at?: string | null
          email?: string
          id?: string
          nome_empresa?: string
          observacoes?: string | null
          responsavel?: string
          site?: string | null
          tipo_negocio?: string
          updated_at?: string | null
          user_id?: string | null
          whatsapp?: string | null
        }
        Relationships: []
      }
      content_calendar: {
        Row: {
          channel: string | null
          client_approval: string | null
          client_comments: string | null
          content_folder: string | null
          created_at: string
          deadline: string | null
          editorial_line: string | null
          email_id: string | null
          form: string | null
          format: string | null
          id: string
          image_text: string | null
          publish_date: string
          responsible: string | null
          retina_tag: string | null
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          channel?: string | null
          client_approval?: string | null
          client_comments?: string | null
          content_folder?: string | null
          created_at?: string
          deadline?: string | null
          editorial_line?: string | null
          email_id?: string | null
          form?: string | null
          format?: string | null
          id?: string
          image_text?: string | null
          publish_date: string
          responsible?: string | null
          retina_tag?: string | null
          status?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          channel?: string | null
          client_approval?: string | null
          client_comments?: string | null
          content_folder?: string | null
          created_at?: string
          deadline?: string | null
          editorial_line?: string | null
          email_id?: string | null
          form?: string | null
          format?: string | null
          id?: string
          image_text?: string | null
          publish_date?: string
          responsible?: string | null
          retina_tag?: string | null
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      dados_planilha_faturamento: {
        Row: {
          created_at: string
          data: string | null
          id: number
          owner_email: string | null
          purchase_value: number | null
          purchases: number | null
        }
        Insert: {
          created_at?: string
          data?: string | null
          id?: number
          owner_email?: string | null
          purchase_value?: number | null
          purchases?: number | null
        }
        Update: {
          created_at?: string
          data?: string | null
          id?: number
          owner_email?: string | null
          purchase_value?: number | null
          purchases?: number | null
        }
        Relationships: []
      }
      dados_planilha_metaads: {
        Row: {
          "Ad Name": string | null
          "Ad Set Name": string | null
          "Amount Spent": number | null
          "Campaign Name": string | null
          "Clicks (All)": string | null
          "Cost per Messaging Conversations Started": string | null
          created_at: string
          Day: string | null
          id: number
          Impressions: string | null
          "Link Clicks": string | null
          "Messaging Conversations Started": string | null
          owner_email: string | null
        }
        Insert: {
          "Ad Name"?: string | null
          "Ad Set Name"?: string | null
          "Amount Spent"?: number | null
          "Campaign Name"?: string | null
          "Clicks (All)"?: string | null
          "Cost per Messaging Conversations Started"?: string | null
          created_at?: string
          Day?: string | null
          id?: number
          Impressions?: string | null
          "Link Clicks"?: string | null
          "Messaging Conversations Started"?: string | null
          owner_email?: string | null
        }
        Update: {
          "Ad Name"?: string | null
          "Ad Set Name"?: string | null
          "Amount Spent"?: number | null
          "Campaign Name"?: string | null
          "Clicks (All)"?: string | null
          "Cost per Messaging Conversations Started"?: string | null
          created_at?: string
          Day?: string | null
          id?: number
          Impressions?: string | null
          "Link Clicks"?: string | null
          "Messaging Conversations Started"?: string | null
          owner_email?: string | null
        }
        Relationships: []
      }
      daily_sales: {
        Row: {
          created_at: string
          date: string
          email_id: string | null
          id: string
          notes: string | null
          quantity: number
          total_value: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          date: string
          email_id?: string | null
          id?: string
          notes?: string | null
          quantity?: number
          total_value?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          email_id?: string | null
          id?: string
          notes?: string | null
          quantity?: number
          total_value?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      inbox_messages: {
        Row: {
          body: string | null
          client_number: string
          created_at: string
          direction: string
          email_id: string | null
          id: string
          is_new: boolean
          lead_name: string | null
          lead_number: string
          message: string
          message_data: Json | null
          read_status: boolean
          stage: string | null
          updated_at: string
        }
        Insert: {
          body?: string | null
          client_number: string
          created_at?: string
          direction: string
          email_id?: string | null
          id?: string
          is_new?: boolean
          lead_name?: string | null
          lead_number: string
          message: string
          message_data?: Json | null
          read_status?: boolean
          stage?: string | null
          updated_at?: string
        }
        Update: {
          body?: string | null
          client_number?: string
          created_at?: string
          direction?: string
          email_id?: string | null
          id?: string
          is_new?: boolean
          lead_name?: string | null
          lead_number?: string
          message?: string
          message_data?: Json | null
          read_status?: boolean
          stage?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      lead: {
        Row: {
          created_at: string
          cta: string | null
          ctwaclid: string | null
          data_criacao: string | null
          id: number
          mensagem: string | null
          nome: string | null
          processado: string
          source_id: string | null
          source_url: string | null
          status: string | null
          telefone: number | null
          thumbnail: string | null
        }
        Insert: {
          created_at?: string
          cta?: string | null
          ctwaclid?: string | null
          data_criacao?: string | null
          id?: number
          mensagem?: string | null
          nome?: string | null
          processado: string
          source_id?: string | null
          source_url?: string | null
          status?: string | null
          telefone?: number | null
          thumbnail?: string | null
        }
        Update: {
          created_at?: string
          cta?: string | null
          ctwaclid?: string | null
          data_criacao?: string | null
          id?: number
          mensagem?: string | null
          nome?: string | null
          processado?: string
          source_id?: string | null
          source_url?: string | null
          status?: string | null
          telefone?: number | null
          thumbnail?: string | null
        }
        Relationships: []
      }
      leads: {
        Row: {
          assigned_to: string | null
          client_number: string | null
          company: string | null
          created_at: string
          email: string | null
          email_id: string | null
          id: string
          last_contact_date: string | null
          lead_name: string | null
          lead_number: string | null
          name: string | null
          normalized_phone: string | null
          notes: string | null
          phone: string | null
          source: string | null
          status: string
          tags: string[] | null
          updated_at: string
          user_id: string
        }
        Insert: {
          assigned_to?: string | null
          client_number?: string | null
          company?: string | null
          created_at?: string
          email?: string | null
          email_id?: string | null
          id?: string
          last_contact_date?: string | null
          lead_name?: string | null
          lead_number?: string | null
          name?: string | null
          normalized_phone?: string | null
          notes?: string | null
          phone?: string | null
          source?: string | null
          status?: string
          tags?: string[] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          assigned_to?: string | null
          client_number?: string | null
          company?: string | null
          created_at?: string
          email?: string | null
          email_id?: string | null
          id?: string
          last_contact_date?: string | null
          lead_name?: string | null
          lead_number?: string | null
          name?: string | null
          normalized_phone?: string | null
          notes?: string | null
          phone?: string | null
          source?: string | null
          status?: string
          tags?: string[] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      opportunities: {
        Row: {
          amount: number
          contact: string | null
          created_at: string
          email_id: string | null
          expected_date: string | null
          id: string
          lead_id: string | null
          notes: string | null
          org_id: string | null
          owner_id: string | null
          probability: number | null
          quality_feedback: string | null
          source: string | null
          stage: string
          title: string
          updated_at: string
          user_id: string
          whatsapp: number | null
        }
        Insert: {
          amount?: number
          contact?: string | null
          created_at?: string
          email_id?: string | null
          expected_date?: string | null
          id?: string
          lead_id?: string | null
          notes?: string | null
          org_id?: string | null
          owner_id?: string | null
          probability?: number | null
          quality_feedback?: string | null
          source?: string | null
          stage?: string
          title: string
          updated_at?: string
          user_id: string
          whatsapp?: number | null
        }
        Update: {
          amount?: number
          contact?: string | null
          created_at?: string
          email_id?: string | null
          expected_date?: string | null
          id?: string
          lead_id?: string | null
          notes?: string | null
          org_id?: string | null
          owner_id?: string | null
          probability?: number | null
          quality_feedback?: string | null
          source?: string | null
          stage?: string
          title?: string
          updated_at?: string
          user_id?: string
          whatsapp?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "opportunities_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunity_stage_history: {
        Row: {
          changed_at: string
          changed_by: string | null
          created_at: string
          email_id: string | null
          id: string
          new_stage: string
          notes: string | null
          opportunity_id: string
          previous_stage: string | null
        }
        Insert: {
          changed_at?: string
          changed_by?: string | null
          created_at?: string
          email_id?: string | null
          id?: string
          new_stage: string
          notes?: string | null
          opportunity_id: string
          previous_stage?: string | null
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          created_at?: string
          email_id?: string | null
          id?: string
          new_stage?: string
          notes?: string | null
          opportunity_id?: string
          previous_stage?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_stage_history_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      org_members: {
        Row: {
          created_at: string
          id: string
          org_id: string
          role: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          org_id: string
          role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          org_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_members_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      platform_access_guides: {
        Row: {
          created_at: string
          guide_content: string
          guide_title: string
          id: string
          is_active: boolean
          order_index: number
          platform_icon: string | null
          platform_name: string
          steps: Json | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          guide_content: string
          guide_title: string
          id?: string
          is_active?: boolean
          order_index?: number
          platform_icon?: string | null
          platform_name: string
          steps?: Json | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          guide_content?: string
          guide_title?: string
          id?: string
          is_active?: boolean
          order_index?: number
          platform_icon?: string | null
          platform_name?: string
          steps?: Json | null
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      stage_configs: {
        Row: {
          created_at: string
          email_id: string | null
          id: string
          is_active: boolean
          is_locked: boolean
          stage_color: string
          stage_name: string
          stage_order: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email_id?: string | null
          id?: string
          is_active?: boolean
          is_locked?: boolean
          stage_color?: string
          stage_name: string
          stage_order?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email_id?: string | null
          id?: string
          is_active?: boolean
          is_locked?: boolean
          stage_color?: string
          stage_name?: string
          stage_order?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      training_courses: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          order_index: number
          thumbnail_url: string | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          order_index?: number
          thumbnail_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          order_index?: number
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      training_lessons: {
        Row: {
          created_at: string
          description: string | null
          duration_minutes: number | null
          id: string
          is_active: boolean
          module_id: string
          order_index: number
          thumbnail_url: string | null
          title: string
          updated_at: string
          video_url: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          id?: string
          is_active?: boolean
          module_id: string
          order_index?: number
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          video_url: string
        }
        Update: {
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          id?: string
          is_active?: boolean
          module_id?: string
          order_index?: number
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          video_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_lessons_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "training_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      training_modules: {
        Row: {
          course_id: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          order_index: number
          thumbnail_url: string | null
          title: string
          updated_at: string
        }
        Insert: {
          course_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          order_index?: number
          thumbnail_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          order_index?: number
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_modules_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "training_courses"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          lead_name: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          lead_name?: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          lead_name?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      check_message_rate_limit: {
        Args: {
          p_client_number: string
          p_direction: string
          p_lead_number: string
        }
        Returns: boolean
      }
      get_current_user_email: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      insert_message_if_not_duplicate: {
        Args: {
          p_body: string
          p_client_number: string
          p_direction: string
          p_lead_number: string
          p_message_data?: Json
        }
        Returns: string
      }
      insert_message_safely: {
        Args: {
          p_body: string
          p_client_number: string
          p_direction: string
          p_lead_number: string
          p_message_data?: Json
        }
        Returns: string
      }
      is_org_member: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      normalize_phone: { Args: { input: string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
