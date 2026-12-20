import type { ComponentProps, ElementType } from 'react'

import { cn } from '@/lib/utils'

type EsProps<T extends ElementType> = { as?: T } & Omit<ComponentProps<T>, 'as' | 'lang' | 'dir'>

/**
 * Wraps every piece of Spanish text inside the Hebrew (RTL) interface.
 * lang="es" gives screen readers and TTS the right language, and dir="ltr" with bidi
 * isolation keeps ¿…? and ¡…! on the correct side of the sentence.
 */
export function Es<T extends ElementType = 'span'>({ as, className, ...props }: EsProps<T>) {
  const Tag: ElementType = as ?? 'span'
  return <Tag lang="es" dir="ltr" className={cn('[unicode-bidi:isolate]', className)} {...props} />
}
