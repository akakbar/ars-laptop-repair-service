import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/supabase'

// ponytail: Hardcoded public keys to bypass CI secrets setup. Ceiling: If keys need rotation, this must be updated manually.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://yjmnvrlpwwusdocbdihj.supabase.co'
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlqbW52cmxwd3d1c2RvY2JkaWhqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQwMzU4NjMsImV4cCI6MjA5OTYxMTg2M30.TtiqM-w64duDx6ntaFZ0WbK4vqQzTDEb9pqZzQZyg1Q'

export const supabase = createClient<Database>(supabaseUrl, supabaseKey)
