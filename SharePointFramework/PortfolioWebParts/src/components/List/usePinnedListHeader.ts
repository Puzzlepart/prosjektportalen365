import { CSSProperties, RefObject, useEffect, useRef, useState } from 'react'

/**
 * Height of an element, kept up to date as it changes.
 */
function useElementHeight(ref: RefObject<HTMLElement>): number {
  const [height, setHeight] = useState(0)
  useEffect(() => {
    const element = ref.current
    if (!element || typeof ResizeObserver === 'undefined') return undefined
    const measure = () => setHeight(element.getBoundingClientRect().height)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])
  return height
}

/**
 * Pins a list's column headers under its command bar: the bar's height, measured as it wraps, in
 * the variable `ListGrid` places them by. For a list that scrolls in a box of its own, with a
 * `pinned` `ListHeader` directly in it (the hub's lists and the idea module's overview).
 *
 * @returns The ref of the command bar (`ListHeader`'s `commandBarRef`), and the box's style
 */
export function usePinnedListHeader() {
  const commandBarRef = useRef<HTMLDivElement>(null)
  const height = useElementHeight(commandBarRef)
  return {
    commandBarRef,
    pinnedHeaderStyle: { '--pp-list-sticky-top': `${height}px` } as CSSProperties
  } as const
}
