import { Navigate, Outlet } from 'react-router'

import { isSupabaseConfigured } from '@/lib/supabase'

import { useAuth } from './auth-context'

export function RequireAuth() {
  const { session, loading } = useAuth()
  // Without Supabase settings (local dev before setup) the app stays open, so the UI can be worked on.
  if (!isSupabaseConfigured) return <Outlet />
  if (loading) return <p className="p-6 text-center text-muted-foreground">טוען…</p>
  return session ? <Outlet /> : <Navigate to="/login" replace />
}
