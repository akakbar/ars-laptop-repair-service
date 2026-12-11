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
      job_products: {
        Row: {
          id: string
          job_id: string
          name: string
          price: number
          product_id: string | null
          quantity: number
        }
        Insert: {
          id?: string
          job_id: string
          name: string
          price: number
          product_id?: string | null
          quantity: number
        }
        Update: {
          id?: string
          job_id?: string
          name?: string
          price?: number
          product_id?: string | null
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: 'job_products_job_id_fkey'
            columns: ['job_id']
            isOneToOne: false
            referencedRelation: 'repair_jobs'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'job_products_product_id_fkey'
            columns: ['product_id']
            isOneToOne: false
            referencedRelation: 'products'
            referencedColumns: ['id']
          },
        ]
      }
      products: {
        Row: {
          created_at: string
          id: string
          min_stock_alert: number
          name: string
          standard_price: number
          stock_level: number
        }
        Insert: {
          created_at?: string
          id?: string
          min_stock_alert: number
          name: string
          standard_price: number
          stock_level: number
        }
        Update: {
          created_at?: string
          id?: string
          min_stock_alert?: number
          name?: string
          standard_price?: number
          stock_level?: number
        }
        Relationships: []
      }
      repair_jobs: {
        Row: {
          address: string | null
          advance_paid: number
          client_name: string
          created_at: string
          device_brand: string
          device_model: string
          device_type: string
          id: string
          job_id: string
          mobile_number: string
          payment_status: string
          repair_charge: number
          repair_issue: string
          repair_notes: string | null
          serial_number: string | null
          status: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          advance_paid: number
          client_name: string
          created_at?: string
          device_brand: string
          device_model: string
          device_type: string
          id?: string
          job_id: string
          mobile_number: string
          payment_status: string
          repair_charge: number
          repair_issue: string
          repair_notes?: string | null
          serial_number?: string | null
          status: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          advance_paid?: number
          client_name?: string
          created_at?: string
          device_brand?: string
          device_model?: string
          device_type?: string
          id?: string
          job_id?: string
          mobile_number?: string
          payment_status?: string
          repair_charge?: number
          repair_issue?: string
          repair_notes?: string | null
          serial_number?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      settings: {
        Row: {
          demo_password: string
          id: number
          owner_name: string
          shop_address: string
          shop_contact: string
          shop_email: string
          shop_name: string
        }
        Insert: {
          demo_password: string
          id?: number
          owner_name: string
          shop_address: string
          shop_contact: string
          shop_email: string
          shop_name: string
        }
        Update: {
          demo_password?: string
          id?: number
          owner_name?: string
          shop_address?: string
          shop_contact?: string
          shop_email?: string
          shop_name?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      adjust_stock: {
        Args: { delta: number; p_id: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
