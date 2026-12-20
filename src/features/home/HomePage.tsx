import { Es } from '@/components/Es'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/auth-context'
import { supabase } from '@/lib/supabase'

// Placeholder until stage 5 (home screen, path map, progress).
export function HomePage() {
  const { session } = useAuth()

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">
          <Es>¡Hola!</Es>
        </h1>
        {session && (
          // scope 'local' clears this device's session before calling the server, so sign-out
          // works offline (QA NET-02) and does not sign the user out on their other devices.
          <Button variant="ghost" onClick={() => supabase?.auth.signOut({ scope: 'local' })}>
            יציאה
          </Button>
        )}
      </header>
      <section className="rounded-xl bg-card p-5 shadow-sm ring-1 ring-border">
        <p className="text-lg">
          השאלה הראשונה שכדאי לדעת: <Es>¿Dónde está el baño?</Es>
        </p>
        <p className="mt-2 text-muted-foreground">השיעורים יגיעו בשלבים הבאים.</p>
      </section>
    </main>
  )
}
