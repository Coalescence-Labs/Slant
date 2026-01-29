// Auto-generated types from Supabase
// Run: npx supabase gen types typescript --project-id <project-id> > lib/database.types.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      personalities: {
        Row: {
          id: string
          name: string
          system_prompt: string
          description: string | null
          created_by: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          system_prompt: string
          description?: string | null
          created_by: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          system_prompt?: string
          description?: string | null
          created_by?: string
          created_at?: string
        }
      }
      responses: {
        Row: {
          id: string
          personality_id: string
          input_text: string
          output_text: string
          metadata: Json
          created_at: string
        }
        Insert: {
          id?: string
          personality_id: string
          input_text: string
          output_text: string
          metadata?: Json
          created_at?: string
        }
        Update: {
          id?: string
          personality_id?: string
          input_text?: string
          output_text?: string
          metadata?: Json
          created_at?: string
        }
      }
      insights: {
        Row: {
          id: string
          response_id: string
          type: 'description' | 'comparison'
          content: string
          comparison_target_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          response_id: string
          type: 'description' | 'comparison'
          content: string
          comparison_target_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          response_id?: string
          type?: 'description' | 'comparison'
          content?: string
          comparison_target_id?: string | null
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}
