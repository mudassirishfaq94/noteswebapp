import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Note = {
  id: string
  user_id: string
  title: string
  description: string
  created_at: string
  updated_at: string
}

export type Password = {
  id: string
  user_id: string
  website: string
  username: string
  password: string
  notes: string
  created_at: string
  updated_at: string
}
