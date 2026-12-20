import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Es } from './Es'

describe('<Es>', () => {
  it('marks Spanish text as left-to-right Spanish', () => {
    render(
      <p>
        איך אומרים <Es>¿Dónde está el baño?</Es> בספרדית
      </p>,
    )
    const es = screen.getByText('¿Dónde está el baño?')
    expect(es).toHaveAttribute('lang', 'es')
    expect(es).toHaveAttribute('dir', 'ltr')
    expect(es.tagName).toBe('SPAN')
  })

  it('can render as another element', () => {
    render(<Es as="p">¡Hola!</Es>)
    expect(screen.getByText('¡Hola!').tagName).toBe('P')
  })
})
