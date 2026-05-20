import { createClient } from '@supabase/supabase-js'
import 'dotenv/config'

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment variables.')
}

// Service role client — bypasses RLS, only used server-side
// NEVER expose the service role key to the frontend
export const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
)

// Helper: throw on Supabase error
export function assertNoError(error, context = 'Database') {
  if (error) {
    console.error(`[Supabase Error] ${context}:`, error.message)
    throw new Error(`${context}: ${error.message}`)
  }
}
