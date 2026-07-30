// Client Supabase, inizializzato solo se le variabili d'ambiente sono presenti.
// In assenza, l'app funziona in modalità DEMO (vedi dataSource.js).

import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabaseConfigured = Boolean(url && anonKey)

export const supabase = supabaseConfigured ? createClient(url, anonKey) : null
