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
      churches: {
        Row: {
          id: string
          name: string
          location: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          location?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          location?: string
          created_at?: string
          updated_at?: string
        }
      }
      zones: {
        Row: {
          id: string
          name: string
          description: string
          church_id: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string
          church_id: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string
          church_id?: string
          created_at?: string
        }
      }
      missional_communities: {
        Row: {
          id: string
          name: string
          zone_id: string
          church_id: string
          leader_name: string
          description: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          zone_id: string
          church_id: string
          leader_name?: string
          description?: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          zone_id?: string
          church_id?: string
          leader_name?: string
          description?: string
          created_at?: string
        }
      }
      souls: {
        Row: {
          id: string
          full_name: string
          phone_number: string | null
          date_won: string
          mc_id: string
          church_id: string
          follow_up_status: 'not_contacted' | 'called' | 'visited' | 'discipled'
          follow_up_notes: string
          last_follow_up_date: string | null
          baptized: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          full_name: string
          phone_number?: string | null
          date_won: string
          mc_id: string
          church_id: string
          follow_up_status?: 'not_contacted' | 'called' | 'visited' | 'discipled'
          follow_up_notes?: string
          last_follow_up_date?: string | null
          baptized?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          full_name?: string
          phone_number?: string | null
          date_won?: string
          mc_id?: string
          church_id?: string
          follow_up_status?: 'not_contacted' | 'called' | 'visited' | 'discipled'
          follow_up_notes?: string
          last_follow_up_date?: string | null
          baptized?: boolean
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}
