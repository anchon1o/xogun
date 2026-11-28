import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Xōgun vive no proxecto Supabase "cousas", no esquema propio "xogun"
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  db: { schema: 'xogun' },
})
