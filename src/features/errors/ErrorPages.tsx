import type { ReactNode } from 'react'
import { isRouteErrorResponse, Link, useRouteError } from 'react-router'

import { buttonVariants } from '@/components/ui/button'

function ErrorScreen({ title, text, action }: { title: string; text: string; action: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="text-muted-foreground">{text}</p>
      {action}
    </main>
  )
}

const homeLink = (
  <Link to="/" className={buttonVariants({ size: 'lg' })}>
    חזרה לדף הבית
  </Link>
)

// QA PERM-09: unknown addresses used to show React Router's English developer screen.
export function NotFoundPage() {
  return <ErrorScreen title="הדף לא נמצא" text="הכתובת לא קיימת. אולי הקישור ישן או שנפלה טעות בהקלדה." action={homeLink} />
}

/** Shown when a route throws while loading or rendering. */
export function RouteError() {
  const error = useRouteError()
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />
  console.error(error)
  return (
    <ErrorScreen
      title="משהו השתבש"
      text="קרתה שגיאה לא צפויה. אפשר לנסות לטעון את הדף מחדש."
      action={
        <button type="button" className={buttonVariants({ size: 'lg' })} onClick={() => window.location.reload()}>
          טעינה מחדש
        </button>
      }
    />
  )
}
