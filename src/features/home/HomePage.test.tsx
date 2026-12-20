import type { Session } from '@supabase/supabase-js'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { AuthContext } from '@/features/auth/auth-context'

import { HomePage } from './HomePage'

const signOut = vi.hoisted(() => vi.fn().mockResolvedValue({ error: null }))
vi.mock('@/lib/supabase', () => ({ supabase: { auth: { signOut } }, isSupabaseConfigured: true }))

describe('HomePage sign-out (QA NET-02)', () => {
  it('signs out of this device only, which works without a network', async () => {
    render(
      <AuthContext value={{ session: { user: { id: 'u1' } } as Session, loading: false }}>
        <HomePage />
      </AuthContext>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'יציאה' }))
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' })
  })
})
