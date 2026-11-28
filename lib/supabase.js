import { createClient } from '@supabase/supabase-js'

// La clé « anon » est publique par nature : la sécurité repose sur les règles
// d'accès de la base (voir supabase/02_verrouillage.sql), pas sur ce secret.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://pnyfmdrtqmbepcjdbbfa.supabase.co'
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBueWZtZHJ0cW1iZXBjamRiYmZhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODExNTkzNDAsImV4cCI6MjA5NjczNTM0MH0.9NJEfyAtE9T7OJNrMO9-NCQD8gSTh6mFftM5QS1UPXE'

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'bb-session' },
})

// Même conversion que public.bb_email() côté base : identifiant → adresse technique.
export function usernameToEmail(username) {
  const bytes = new TextEncoder().encode(String(username || '').trim().toLowerCase())
  const hex = Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('')
  return `${hex}@eleves.brevet-booster.invalid`
}
