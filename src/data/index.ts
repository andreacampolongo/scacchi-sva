import { isConfigured } from '../lib/supabase'
import { demoApi } from './demoApi'
import { supabaseApi } from './supabaseApi'

/** Demo mode when Supabase isn't configured, or when forced with VITE_DEMO=1. */
export const api = isConfigured && import.meta.env.VITE_DEMO !== '1' ? supabaseApi : demoApi
export type * from './types'
