import { CSSProperties, FocusEvent, PointerEvent, useEffect, useRef, useState } from 'react'
import { IGrowingTextareaProps } from './types'
import { useGlidingHeight } from './useGlidingHeight'

/** The lines of a field that is not in use. */
const CLOSED_LINES = 2

/** The lines a field opens to when its column, or the form, names none. */
const DEFAULT_LINES = 3

/**
 * Component logic hook for `GrowingTextarea`: the least number of lines it shows, the field's own
 * while it has the focus and two otherwise. As the focus leaves, the height the user dragged the
 * corner to goes too, so the field is as it was before it was used, with the text it has now. The
 * height glides both ways (`useGlidingHeight`).
 */
export function useGrowingTextarea({ lines, onFocus, onBlur }: IGrowingTextareaProps) {
  const [isOpen, setIsOpen] = useState(false)
  const glideFrom = useGlidingHeight(isOpen)
  const isPointerDown = useRef(false)
  const closing = useRef<ReturnType<typeof setTimeout>>()

  useEffect(() => {
    if (!isOpen) return undefined
    const onDown = () => (isPointerDown.current = true)
    const onUp = () => (isPointerDown.current = false)
    document.addEventListener('pointerdown', onDown, true)
    document.addEventListener('pointerup', onUp, true)
    document.addEventListener('pointercancel', onUp, true)
    return () => {
      document.removeEventListener('pointerdown', onDown, true)
      document.removeEventListener('pointerup', onUp, true)
      document.removeEventListener('pointercancel', onUp, true)
      isPointerDown.current = false
    }
  }, [isOpen])

  useEffect(() => () => clearTimeout(closing.current), [])

  /**
   * Closes the field once the click that took the focus is over: closed as the button goes down,
   * what lies under the field moves, and the button comes up on something else, so nothing is
   * clicked. A field that has the focus after all (its label was clicked) stays open.
   */
  const close = (field: HTMLTextAreaElement) => {
    const closeSoon = () => {
      closing.current = setTimeout(() => {
        if (document.activeElement === field) return
        glideFrom(field)
        field.style.height = ''
        setIsOpen(false)
      })
    }
    if (isPointerDown.current) document.addEventListener('pointerup', closeSoon, { once: true })
    else closeSoon()
  }

  /**
   * Takes the focus once the corner of a field that is not in use has been dragged: the browser
   * does not give it, and the height would then stay, since no focus leaves the field.
   */
  const focusWhenDragged = (field: HTMLTextAreaElement) => {
    const onUp = () => {
      if (field.style.height && document.activeElement !== field) field.focus()
    }
    document.addEventListener('pointerup', onUp, { once: true })
  }

  const leastLines = isOpen ? Math.max(lines || DEFAULT_LINES, CLOSED_LINES) : CLOSED_LINES
  return {
    style: { '--least-lines': leastLines } as CSSProperties,
    onPointerDown: (event: PointerEvent<HTMLTextAreaElement>) =>
      focusWhenDragged(event.currentTarget),
    onFocus: (event: FocusEvent<HTMLTextAreaElement>) => {
      glideFrom(event.currentTarget)
      setIsOpen(true)
      onFocus?.(event)
    },
    onBlur: (event: FocusEvent<HTMLTextAreaElement>) => {
      close(event.currentTarget)
      onBlur?.(event)
    }
  }
}
