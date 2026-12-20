import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

import { RouteError } from '@/features/errors/ErrorPages'

import { routes } from './routes'

describe('routes (QA PERM-09)', () => {
  it.each(['/abc', '/login/xyz'])('shows a Hebrew "not found" page for %s', (path) => {
    render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)
    expect(screen.getByRole('heading', { name: 'הדף לא נמצא' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'חזרה לדף הבית' })).toHaveAttribute('href', '/')
    expect(screen.queryByText(/Unexpected Application Error/)).not.toBeInTheDocument()
  })

  it('shows a Hebrew error page when a screen throws', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    function Boom(): never {
      throw new Error('boom')
    }
    const router = createMemoryRouter([{ errorElement: <RouteError />, children: [{ path: '/', element: <Boom /> }] }])
    render(<RouterProvider router={router} />)
    expect(screen.getByRole('heading', { name: 'משהו השתבש' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'טעינה מחדש' })).toBeInTheDocument()
    vi.restoreAllMocks()
  })
})
