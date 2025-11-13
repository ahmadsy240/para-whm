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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action_description: string
          activity_type: Database["public"]["Enums"]["activity_type"]
          created_at: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          ip_address: string | null
          metadata: Json | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action_description: string
          activity_type: Database["public"]["Enums"]["activity_type"]
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action_description?: string
          activity_type?: Database["public"]["Enums"]["activity_type"]
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      governorates: {
        Row: {
          code: string
          created_at: string | null
          id: string
          is_active: boolean | null
          name_ar: string
          name_en: string
          updated_at: string | null
        }
        Insert: {
          code: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name_ar: string
          name_en: string
          updated_at?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name_ar?: string
          name_en?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      order_items: {
        Row: {
          created_at: string | null
          id: string
          is_gift: boolean | null
          notes: string | null
          order_id: string
          product_id: string
          quantity: number
          subtotal: number | null
          unit_price: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_gift?: boolean | null
          notes?: string | null
          order_id: string
          product_id: string
          quantity: number
          subtotal?: number | null
          unit_price: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_gift?: boolean | null
          notes?: string | null
          order_id?: string
          product_id?: string
          quantity?: number
          subtotal?: number | null
          unit_price?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      order_modifications: {
        Row: {
          created_at: string | null
          field_name: string | null
          id: string
          item_id: string | null
          modification_type: Database["public"]["Enums"]["modification_type"]
          modified_by: string
          new_value: string | null
          old_value: string | null
          order_id: string
          reason: string | null
        }
        Insert: {
          created_at?: string | null
          field_name?: string | null
          id?: string
          item_id?: string | null
          modification_type: Database["public"]["Enums"]["modification_type"]
          modified_by: string
          new_value?: string | null
          old_value?: string | null
          order_id: string
          reason?: string | null
        }
        Update: {
          created_at?: string | null
          field_name?: string | null
          id?: string
          item_id?: string | null
          modification_type?: Database["public"]["Enums"]["modification_type"]
          modified_by?: string
          new_value?: string | null
          old_value?: string | null
          order_id?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_modifications_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_status_history: {
        Row: {
          changed_by: string
          created_at: string | null
          id: string
          new_status: Database["public"]["Enums"]["order_status"]
          notes: string | null
          old_status: Database["public"]["Enums"]["order_status"] | null
          order_id: string
        }
        Insert: {
          changed_by: string
          created_at?: string | null
          id?: string
          new_status: Database["public"]["Enums"]["order_status"]
          notes?: string | null
          old_status?: Database["public"]["Enums"]["order_status"] | null
          order_id: string
        }
        Update: {
          changed_by?: string
          created_at?: string | null
          id?: string
          new_status?: Database["public"]["Enums"]["order_status"]
          notes?: string | null
          old_status?: Database["public"]["Enums"]["order_status"] | null
          order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_status_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          approved_at: string | null
          cancelled_at: string | null
          created_at: string | null
          created_by: string
          delivered_at: string | null
          driver_id: string | null
          id: string
          notes: string | null
          order_number: string
          pharmacy_id: string
          picked_up_at: string | null
          preparing_started_at: string | null
          ready_at: string | null
          rejected_at: string | null
          rejection_reason: string | null
          review_started_at: string | null
          status: Database["public"]["Enums"]["order_status"]
          submitted_at: string | null
          supervisor_id: string | null
          total_amount: number | null
          updated_at: string | null
          warehouse_id: string | null
        }
        Insert: {
          approved_at?: string | null
          cancelled_at?: string | null
          created_at?: string | null
          created_by: string
          delivered_at?: string | null
          driver_id?: string | null
          id?: string
          notes?: string | null
          order_number: string
          pharmacy_id: string
          picked_up_at?: string | null
          preparing_started_at?: string | null
          ready_at?: string | null
          rejected_at?: string | null
          rejection_reason?: string | null
          review_started_at?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          submitted_at?: string | null
          supervisor_id?: string | null
          total_amount?: number | null
          updated_at?: string | null
          warehouse_id?: string | null
        }
        Update: {
          approved_at?: string | null
          cancelled_at?: string | null
          created_at?: string | null
          created_by?: string
          delivered_at?: string | null
          driver_id?: string | null
          id?: string
          notes?: string | null
          order_number?: string
          pharmacy_id?: string
          picked_up_at?: string | null
          preparing_started_at?: string | null
          ready_at?: string | null
          rejected_at?: string | null
          rejection_reason?: string | null
          review_started_at?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          submitted_at?: string | null
          supervisor_id?: string | null
          total_amount?: number | null
          updated_at?: string | null
          warehouse_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_pharmacy_id_fkey"
            columns: ["pharmacy_id"]
            isOneToOne: false
            referencedRelation: "pharmacies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_warehouse_id_fkey"
            columns: ["warehouse_id"]
            isOneToOne: false
            referencedRelation: "warehouses"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_metrics: {
        Row: {
          active_hours: number | null
          average_delivery_time_minutes: number | null
          created_at: string | null
          customer_visits: number | null
          id: string
          late_deliveries: number | null
          metric_date: string
          on_time_deliveries: number | null
          orders_cancelled: number | null
          orders_created: number | null
          orders_delivered: number | null
          rating_average: number | null
          total_distance_km: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          active_hours?: number | null
          average_delivery_time_minutes?: number | null
          created_at?: string | null
          customer_visits?: number | null
          id?: string
          late_deliveries?: number | null
          metric_date?: string
          on_time_deliveries?: number | null
          orders_cancelled?: number | null
          orders_created?: number | null
          orders_delivered?: number | null
          rating_average?: number | null
          total_distance_km?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          active_hours?: number | null
          average_delivery_time_minutes?: number | null
          created_at?: string | null
          customer_visits?: number | null
          id?: string
          late_deliveries?: number | null
          metric_date?: string
          on_time_deliveries?: number | null
          orders_cancelled?: number | null
          orders_created?: number | null
          orders_delivered?: number | null
          rating_average?: number | null
          total_distance_km?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      pharmacies: {
        Row: {
          address: string
          created_at: string | null
          email: string | null
          governorate_id: string
          id: string
          is_active: boolean | null
          latitude: number | null
          license_number: string
          longitude: number | null
          name_ar: string
          name_en: string
          phone: string
          region_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          address: string
          created_at?: string | null
          email?: string | null
          governorate_id: string
          id?: string
          is_active?: boolean | null
          latitude?: number | null
          license_number: string
          longitude?: number | null
          name_ar: string
          name_en: string
          phone: string
          region_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          address?: string
          created_at?: string | null
          email?: string | null
          governorate_id?: string
          id?: string
          is_active?: boolean | null
          latitude?: number | null
          license_number?: string
          longitude?: number | null
          name_ar?: string
          name_en?: string
          phone?: string
          region_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pharmacies_governorate_id_fkey"
            columns: ["governorate_id"]
            isOneToOne: false
            referencedRelation: "governorates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pharmacies_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      product_categories: {
        Row: {
          code: string
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name_ar: string
          name_en: string
          updated_at: string | null
        }
        Insert: {
          code: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name_ar: string
          name_en: string
          updated_at?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name_ar?: string
          name_en?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      products: {
        Row: {
          barcode: string | null
          category_id: string | null
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          manufacturer: string | null
          name_ar: string
          name_en: string
          requires_prescription: boolean | null
          sku: string
          unit: string
          unit_price: number
          updated_at: string | null
        }
        Insert: {
          barcode?: string | null
          category_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          manufacturer?: string | null
          name_ar: string
          name_en: string
          requires_prescription?: boolean | null
          sku: string
          unit?: string
          unit_price: number
          updated_at?: string | null
        }
        Update: {
          barcode?: string | null
          category_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          manufacturer?: string | null
          name_ar?: string
          name_en?: string
          requires_prescription?: boolean | null
          sku?: string
          unit?: string
          unit_price?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          email: string | null
          full_name: string | null
          governorate_id: string | null
          id: string
          phone: string | null
          region_id: string | null
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          governorate_id?: string | null
          id: string
          phone?: string | null
          region_id?: string | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          governorate_id?: string | null
          id?: string
          phone?: string | null
          region_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_governorate_id_fkey"
            columns: ["governorate_id"]
            isOneToOne: false
            referencedRelation: "governorates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      regions: {
        Row: {
          code: string
          created_at: string | null
          governorate_id: string
          id: string
          is_active: boolean | null
          name_ar: string
          name_en: string
          updated_at: string | null
        }
        Insert: {
          code: string
          created_at?: string | null
          governorate_id: string
          id?: string
          is_active?: boolean | null
          name_ar: string
          name_en: string
          updated_at?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          governorate_id?: string
          id?: string
          is_active?: boolean | null
          name_ar?: string
          name_en?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "regions_governorate_id_fkey"
            columns: ["governorate_id"]
            isOneToOne: false
            referencedRelation: "governorates"
            referencedColumns: ["id"]
          },
        ]
      }
      route_tracking: {
        Row: {
          created_at: string | null
          duration_minutes: number | null
          end_location_lat: number | null
          end_location_lng: number | null
          ended_at: string | null
          id: string
          notes: string | null
          order_id: string | null
          route_type: string
          start_location_lat: number | null
          start_location_lng: number | null
          started_at: string
          total_distance: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          duration_minutes?: number | null
          end_location_lat?: number | null
          end_location_lng?: number | null
          ended_at?: string | null
          id?: string
          notes?: string | null
          order_id?: string | null
          route_type: string
          start_location_lat?: number | null
          start_location_lng?: number | null
          started_at?: string
          total_distance?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          duration_minutes?: number | null
          end_location_lat?: number | null
          end_location_lng?: number | null
          ended_at?: string | null
          id?: string
          notes?: string | null
          order_id?: string | null
          route_type?: string
          start_location_lat?: number | null
          start_location_lng?: number | null
          started_at?: string
          total_distance?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "route_tracking_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      user_locations: {
        Row: {
          accuracy: number | null
          altitude: number | null
          battery_level: number | null
          created_at: string | null
          heading: number | null
          id: string
          is_active: boolean | null
          latitude: number
          longitude: number
          recorded_at: string
          speed: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          accuracy?: number | null
          altitude?: number | null
          battery_level?: number | null
          created_at?: string | null
          heading?: number | null
          id?: string
          is_active?: boolean | null
          latitude: number
          longitude: number
          recorded_at?: string
          speed?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          accuracy?: number | null
          altitude?: number | null
          battery_level?: number | null
          created_at?: string | null
          heading?: number | null
          id?: string
          is_active?: boolean | null
          latitude?: number
          longitude?: number
          recorded_at?: string
          speed?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      warehouses: {
        Row: {
          address: string
          capacity: number | null
          code: string
          created_at: string | null
          email: string | null
          governorate_id: string
          id: string
          is_active: boolean | null
          latitude: number | null
          longitude: number | null
          manager_id: string | null
          name_ar: string
          name_en: string
          phone: string
          region_id: string
          updated_at: string | null
        }
        Insert: {
          address: string
          capacity?: number | null
          code: string
          created_at?: string | null
          email?: string | null
          governorate_id: string
          id?: string
          is_active?: boolean | null
          latitude?: number | null
          longitude?: number | null
          manager_id?: string | null
          name_ar: string
          name_en: string
          phone: string
          region_id: string
          updated_at?: string | null
        }
        Update: {
          address?: string
          capacity?: number | null
          code?: string
          created_at?: string | null
          email?: string | null
          governorate_id?: string
          id?: string
          is_active?: boolean | null
          latitude?: number | null
          longitude?: number | null
          manager_id?: string | null
          name_ar?: string
          name_en?: string
          phone?: string
          region_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "warehouses_governorate_id_fkey"
            columns: ["governorate_id"]
            isOneToOne: false
            referencedRelation: "governorates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warehouses_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_order_with_items: {
        Args: {
          p_created_by: string
          p_items: Json
          p_notes?: string | null
          p_pharmacy_id: string
        }
        Returns: {
          order_id: string
          order_number: string
        }[]
      }
      calculate_order_total: { Args: { order_uuid: string }; Returns: number }
      generate_order_number: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      activity_type:
        | "login"
        | "logout"
        | "order_created"
        | "order_updated"
        | "order_status_changed"
        | "location_updated"
        | "route_started"
        | "route_ended"
        | "user_created"
        | "user_updated"
        | "role_changed"
        | "pharmacy_created"
        | "pharmacy_updated"
        | "warehouse_created"
        | "warehouse_updated"
        | "product_created"
        | "product_updated"
        | "report_generated"
        | "settings_changed"
        | "data_exported"
        | "other"
      app_role:
        | "admin"
        | "supervisor"
        | "pharmacy"
        | "representative"
        | "delivery"
        | "warehouse_manager"
        | "driver"
      modification_type:
        | "quantity_changed"
        | "item_added"
        | "item_removed"
        | "gift_added"
        | "status_changed"
        | "notes_updated"
      order_status:
        | "pending"
        | "under_review"
        | "approved"
        | "rejected"
        | "preparing"
        | "ready_for_delivery"
        | "out_for_delivery"
        | "delivered"
        | "cancelled"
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
      activity_type: [
        "login",
        "logout",
        "order_created",
        "order_updated",
        "order_status_changed",
        "location_updated",
        "route_started",
        "route_ended",
        "user_created",
        "user_updated",
        "role_changed",
        "pharmacy_created",
        "pharmacy_updated",
        "warehouse_created",
        "warehouse_updated",
        "product_created",
        "product_updated",
        "report_generated",
        "settings_changed",
        "data_exported",
        "other",
      ],
      app_role: [
        "admin",
        "supervisor",
        "pharmacy",
        "representative",
        "delivery",
        "warehouse_manager",
        "driver",
      ],
      modification_type: [
        "quantity_changed",
        "item_added",
        "item_removed",
        "gift_added",
        "status_changed",
        "notes_updated",
      ],
      order_status: [
        "pending",
        "under_review",
        "approved",
        "rejected",
        "preparing",
        "ready_for_delivery",
        "out_for_delivery",
        "delivered",
        "cancelled",
      ],
    },
  },
} as const
