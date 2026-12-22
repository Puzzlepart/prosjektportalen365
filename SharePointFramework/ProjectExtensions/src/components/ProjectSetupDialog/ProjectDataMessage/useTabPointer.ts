import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

/** How near the message's corners the pointer may come, so it stays on the straight edge. */
const EDGE_INSET = 16

/**
 * Where along the message's lower edge the pointer goes to be above the middle of its target,
 * kept off the message's rounded corners.
 *
 * @param messageLeft The message's left edge
 * @param messageWidth The message's width
 * @param targetLeft The target's left edge, measured as the message's
 * @param targetWidth The target's width
 */
export function pointerOffset(
  messageLeft: number,
  messageWidth: number,
  targetLeft: number,
  targetWidth: number
): number {
  const middle = targetLeft + targetWidth / 2 - messageLeft
  const last = Math.max(messageWidth - EDGE_INSET, EDGE_INSET)
  return Math.round(Math.min(Math.max(middle, EDGE_INSET), last))
}

/**
 * An element's left edge in the page's layout. Unlike `getBoundingClientRect` it is not scaled
 * by a transform, and the dialog scales while it opens.
 */
function layoutLeft(element: HTMLElement): number {
  let left = 0
  for (let node = element; node; node = node.offsetParent as HTMLElement) left += node.offsetLeft
  return left
}

/**
 * Keeps a pointer on the message's lower edge above the middle of the tab it points at: as the
 * tabs before it change width (a count comes and goes), and as the dialog does.
 *
 * @param tabId The tab's id
 */
export function useTabPointer(tabId: string) {
  const ref = useRef<HTMLDivElement>(null)
  const [left, setLeft] = useState<number>()

  const measure = useCallback(() => {
    const message = ref.current
    const tab = document.getElementById(tabId)
    if (!message || !tab) return
    const next = pointerOffset(
      layoutLeft(message),
      message.offsetWidth,
      layoutLeft(tab),
      tab.offsetWidth
    )
    setLeft((current) => (current === next ? current : next))
  }, [tabId])

  // After every render: a count on a tab before the target moves it without resizing it.
  useLayoutEffect(measure)

  useEffect(() => {
    const message = ref.current
    const tab = document.getElementById(tabId)
    if (!message || !tab || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(message)
    Array.from(tab.parentElement?.children ?? [tab]).forEach((sibling) => observer.observe(sibling))
    return () => observer.disconnect()
  }, [measure, tabId])

  return { ref, left }
}
