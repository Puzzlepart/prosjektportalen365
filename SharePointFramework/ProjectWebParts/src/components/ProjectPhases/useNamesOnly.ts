import { RefObject, useLayoutEffect, useRef, useState } from 'react'

/**
 * The width the list's steps need to stand on one row with their sub texts: each step at its
 * smallest width, with its padding and margins, and the gaps between them. A phase has a smallest
 * width only in a row with decision points, so a row of phases alone gives none, as does a row
 * read while it shows names only. Read from the styles the steps have, so no size is written
 * twice.
 *
 * @param list The list of steps
 */
export function getNeededWidth(list: HTMLElement): number | undefined {
  const steps = Array.from(list.children)
  if (steps.length === 0) return undefined
  let needed = (parseFloat(getComputedStyle(list).columnGap) || 0) * (steps.length - 1)
  for (const step of steps) {
    const style = getComputedStyle(step)
    // A decision point keeps the width it is given; a phase grows from its smallest one.
    const size = parseFloat(style.flexGrow) > 0 ? style.minWidth : style.width
    const padding =
      style.boxSizing === 'border-box'
        ? 0
        : (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0)
    needed +=
      parseFloat(size) +
      padding +
      (parseFloat(style.marginLeft) || 0) +
      (parseFloat(style.marginRight) || 0)
  }
  return Number.isNaN(needed) ? undefined : needed
}

/** The width the list has for its steps: its own, less its padding. */
function getRoom(list: HTMLElement): number {
  const style = getComputedStyle(list)
  return (
    list.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0)
  )
}

/**
 * Whether the phase list shows its steps by name only. A row with decision points has many steps
 * to share its width; where they do not fit on one row with their sub texts, the row shows the
 * names alone and each phase is as wide as its name needs, so the steps hold one row where they
 * otherwise broke into two. A row that fits, and a row of phases alone, is left as it is.
 *
 * The width the steps need is measured while the sub texts are shown, and kept: in a row of names
 * the phases have no smallest width to read. It is measured anew when `steps` changes.
 *
 * @param listRef The list of steps
 * @param steps What the row holds: its steps, and which of them the project stands in
 */
export function useNamesOnly(listRef: RefObject<HTMLElement>, steps: string): boolean {
  const [namesOnly, setNamesOnly] = useState(false)
  const needed = useRef<number>()

  useLayoutEffect(() => {
    needed.current = undefined
    setNamesOnly(false)
  }, [steps])

  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    if (!namesOnly) needed.current = getNeededWidth(list)
    const fit = () => {
      if (needed.current !== undefined) setNamesOnly(getRoom(list) < needed.current)
    }
    fit()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(fit)
    observer.observe(list)
    return () => observer.disconnect()
  }, [steps, namesOnly])

  return namesOnly
}
