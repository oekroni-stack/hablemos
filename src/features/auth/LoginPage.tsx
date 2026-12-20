import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'

import { Es } from '@/components/Es'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase'

import { useAuth } from './auth-context'

export function LoginPage() {
  const { session } = useAuth()
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')

  if (session) return <Navigate to="/" replace />

  const redirectTo = window.location.origin

  async function signInWithGoogle() {
    await supabase?.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } })
  }

  async function sendMagicLink(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return
    setStatus('sending')
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo } })
    setStatus(error ? 'error' : 'sent')
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-8 p-6">
      <header className="space-y-2 text-center">
        <h1 className="text-3xl font-bold">
          <Es>¡Hablemos!</Es>
        </h1>
        <p className="text-muted-foreground">לומדים ספרדית, כמה דקות ביום</p>
      </header>

      {!supabase ? (
        <p role="alert" className="rounded-lg bg-muted p-4 text-sm">
          Supabase עוד לא מחובר. צריך להעתיק את <code>.env.example</code> ל־<code>.env.local</code> ולמלא את הערכים.
        </p>
      ) : (
        <div className="space-y-6">
          <Button size="lg" className="w-full" onClick={signInWithGoogle}>
            כניסה עם Google
          </Button>
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            או
            <span className="h-px flex-1 bg-border" />
          </div>
          <form onSubmit={sendMagicLink} className="space-y-3">
            <label htmlFor="email" className="block text-sm font-medium">
              קישור כניסה במייל
            </label>
            <input
              id="email"
              type="email"
              dir="ltr"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-base"
            />
            <Button type="submit" variant="outline" className="w-full" disabled={status === 'sending'}>
              {status === 'sending' ? 'שולח…' : 'שליחת קישור'}
            </Button>
            <p aria-live="polite" className="text-sm">
              {status === 'sent' && 'שלחנו קישור. כדאי לבדוק את תיבת המייל.'}
              {status === 'error' && 'משהו השתבש. אפשר לנסות שוב.'}
            </p>
          </form>
        </div>
      )}
    </main>
  )
}
