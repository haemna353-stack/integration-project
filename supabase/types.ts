// supabase/types.ts
// Generated TypeScript types from Supabase schema
// Based on migrations: 001_initial_schema.sql, 002_rls_policies.sql, 003_recommendations_table.sql, 004_seed_data.sql

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      USERS: {
        Row: {
          id: string
          full_name: string
          email: string
          role: 'client' | 'admin'
          created_at: string
        }
        Insert: {
          id?: string
          full_name: string
          email: string
          role?: 'client' | 'admin'
          created_at?: string
        }
        Update: {
          id?: string
          full_name?: string
          email?: string
          role?: 'client' | 'admin'
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "CARTS_user_id_fkey"
            columns: ["id"]
            isOneToMany: true
            referencedRelation: "CARTS"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "ORDERS_user_id_fkey"
            columns: ["id"]
            isOneToMany: true
            referencedRelation: "ORDERS"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "INTERACTIONS_user_id_fkey"
            columns: ["id"]
            isOneToMany: true
            referencedRelation: "INTERACTIONS"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "RECOMMENDATIONS_user_id_fkey"
            columns: ["id"]
            isOneToMany: true
            referencedRelation: "RECOMMENDATIONS"
            referencedColumns: ["user_id"]
          }
        ]
      }
      CATEGORIES: {
        Row: {
          id: string
          name: string
          description: string | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "PRODUCTS_category_id_fkey"
            columns: ["id"]
            isOneToMany: true
            referencedRelation: "PRODUCTS"
            referencedColumns: ["category_id"]
          }
        ]
      }
      PRODUCTS: {
        Row: {
          id: string
          category_id: string
          name: string
          description: string | null
          price: number
          image_url: string | null
          stock: number
          created_at: string
        }
        Insert: {
          id?: string
          category_id: string
          name: string
          description?: string | null
          price: number
          image_url?: string | null
          stock?: number
          created_at?: string
        }
        Update: {
          id?: string
          category_id?: string
          name?: string
          description?: string | null
          price?: number
          image_url?: string | null
          stock?: number
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "PRODUCTS_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "CATEGORIES"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "CART_ITEMS_product_id_fkey"
            columns: ["id"]
            isOneToMany: true
            referencedRelation: "CART_ITEMS"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "ORDER_ITEMS_product_id_fkey"
            columns: ["id"]
            isOneToMany: true
            referencedRelation: "ORDER_ITEMS"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "INTERACTIONS_product_id_fkey"
            columns: ["id"]
            isOneToMany: true
            referencedRelation: "INTERACTIONS"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "RECOMMENDATIONS_product_id_fkey"
            columns: ["id"]
            isOneToMany: true
            referencedRelation: "RECOMMENDATIONS"
            referencedColumns: ["product_id"]
          }
        ]
      }
      CARTS: {
        Row: {
          id: string
          user_id: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "CARTS_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "USERS"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "CART_ITEMS_cart_id_fkey"
            columns: ["id"]
            isOneToMany: true
            referencedRelation: "CART_ITEMS"
            referencedColumns: ["cart_id"]
          }
        ]
      }
      CART_ITEMS: {
        Row: {
          id: string
          cart_id: string
          product_id: string
          quantity: number
          created_at: string
        }
        Insert: {
          id?: string
          cart_id: string
          product_id: string
          quantity?: number
          created_at?: string
        }
        Update: {
          id?: string
          cart_id?: string
          product_id?: string
          quantity?: number
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "CART_ITEMS_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: false
            referencedRelation: "CARTS"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "CART_ITEMS_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "PRODUCTS"
            referencedColumns: ["id"]
          }
        ]
      }
      ORDERS: {
        Row: {
          id: string
          user_id: string
          total_amount: number
          status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled'
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          total_amount: number
          status?: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled'
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          total_amount?: number
          status?: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled'
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ORDERS_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "USERS"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ORDER_ITEMS_order_id_fkey"
            columns: ["id"]
            isOneToMany: true
            referencedRelation: "ORDER_ITEMS"
            referencedColumns: ["order_id"]
          }
        ]
      }
      ORDER_ITEMS: {
        Row: {
          id: string
          order_id: string
          product_id: string
          quantity: number
          unit_price: number
          created_at: string
        }
        Insert: {
          id?: string
          order_id: string
          product_id: string
          quantity?: number
          unit_price: number
          created_at?: string
        }
        Update: {
          id?: string
          order_id?: string
          product_id?: string
          quantity?: number
          unit_price?: number
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ORDER_ITEMS_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "ORDERS"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ORDER_ITEMS_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "PRODUCTS"
            referencedColumns: ["id"]
          }
        ]
      }
      INTERACTIONS: {
        Row: {
          id: string
          user_id: string
          product_id: string
          interaction_type: 'view' | 'add_to_cart' | 'purchase'
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          product_id: string
          interaction_type: 'view' | 'add_to_cart' | 'purchase'
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          product_id?: string
          interaction_type?: 'view' | 'add_to_cart' | 'purchase'
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "INTERACTIONS_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "USERS"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "INTERACTIONS_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "PRODUCTS"
            referencedColumns: ["id"]
          }
        ]
      }
      RECOMMENDATIONS: {
        Row: {
          id: string
          user_id: string
          product_id: string
          score: number
          model_type: 'content_based' | 'collaborative' | 'hybrid'
          generated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          product_id: string
          score: number
          model_type: 'content_based' | 'collaborative' | 'hybrid'
          generated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          product_id?: string
          score?: number
          model_type?: 'content_based' | 'collaborative' | 'hybrid'
          generated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "RECOMMENDATIONS_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "USERS"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "RECOMMENDATIONS_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "PRODUCTS"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      handle_new_user: {
        Args: Record<PropertyKey, never>
        Returns: unknown
      }
    }
    Enums: {
      user_role: 'client' | 'admin'
      order_status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled'
      interaction_type: 'view' | 'add_to_cart' | 'purchase'
      model_type: 'content_based' | 'collaborative' | 'hybrid'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

export type Tables<
  PublicTableNameOrOptions extends
    | keyof (Database['public']['Tables'] & Database['public']['Views'])
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof (Database[PublicTableNameOrOptions['schema']]['Tables'] &
        Database[PublicTableNameOrOptions['schema']]['Views'])
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions['schema']]['Tables'] &
      Database[PublicTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : PublicTableNameOrOptions extends keyof (Database['public']['Tables'] &
        Database['public']['Views'])
    ? (Database['public']['Tables'] &
        Database['public']['Views'])[PublicTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  PublicTableNameOrOptions extends
    | keyof (Database['public']['Tables'] & Database['public']['Views'])
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof (Database[PublicTableNameOrOptions['schema']]['Tables'] &
        Database[PublicTableNameOrOptions['schema']]['Views'])
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions['schema']]['Tables'] &
      Database[PublicTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : PublicTableNameOrOptions extends keyof (Database['public']['Tables'] &
        Database['public']['Views'])
    ? (Database['public']['Tables'] &
        Database['public']['Views'])[PublicTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  PublicTableNameOrOptions extends
    | keyof (Database['public']['Tables'] & Database['public']['Views'])
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof (Database[PublicTableNameOrOptions['schema']]['Tables'] &
        Database[PublicTableNameOrOptions['schema']]['Views'])
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions['schema']]['Tables'] &
      Database[PublicTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : PublicTableNameOrOptions extends keyof (Database['public']['Tables'] &
        Database['public']['Views'])
    ? (Database['public']['Tables'] &
        Database['public']['Views'])[PublicTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  PublicEnumNameOrOptions extends
    | keyof Database['public']['Enums']
    | { schema: keyof Database },
  EnumName extends PublicEnumNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicEnumNameOrOptions['schema']]['Enums']
    : never = never,
> = PublicEnumNameOrOptions extends { schema: keyof Database }
  ? Database[PublicEnumNameOrOptions['schema']]['Enums'][EnumName]
  : PublicEnumNameOrOptions extends keyof Database['public']['Enums']
    ? Database['public']['Enums'][PublicEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof Database['public']['CompositeTypes']
    | { schema: keyof Database },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof Database }
  ? Database[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof Database['public']['CompositeTypes']
    ? Database['public']['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never