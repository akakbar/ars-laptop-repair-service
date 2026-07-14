import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/supabase'

const supabaseUrl = 'https://yjmnvrlpwwusdocbdihj.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlqbW52cmxwd3d1c2RvY2JkaWhqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQwMzU4NjMsImV4cCI6MjA5OTYxMTg2M30.TtiqM-w64duDx6ntaFZ0WbK4vqQzTDEb9pqZzQZyg1Q'

export const supabase = createClient<Database>(supabaseUrl, supabaseKey)
