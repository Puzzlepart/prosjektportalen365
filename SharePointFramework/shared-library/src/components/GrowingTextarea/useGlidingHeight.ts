import { motionTokens } from '@fluentui/react-components'
import { useLayoutEffect, useRef } from 'react'

/**
 * Lets a field's height glide to what the next render makes it, instead of jumping there. Measured
 * rather than a CSS transition: the height is `auto`, or one the user dragged it to, and only some
 * browsers can move between those. A user who has turned animations off gets the jump.
 *
 * @param isOpen The state whose change changes the height
 *
 * @returns `glideFrom`, to call with the field right before that change
 */
export function useGlidingHeight(isOpen: boolean) {
  const start = useRef<{ field: HTMLTextAreaElement; height: number }>()
  const motion = useRef<Animation>()

  useLayoutEffect(() => {
    if (!start.current) return
    const { field, height } = start.current
    start.current = undefined
    // A field left while it still opens glides back from where it is, not from where it was going.
    motion.current?.cancel()
    const end = field.offsetHeight
    if (height === end || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    motion.current = field.animate?.(
      [height, end].map((value) => ({
        height: `${value}px`,
        minHeight: '0px',
        maxHeight: 'none'
      })),
      { duration: motionTokens.durationGentle, easing: motionTokens.curveEasyEase }
    )
  }, [isOpen])

  return (field: HTMLTextAreaElement) => {
    start.current = { field, height: field.offsetHeight }
  }
}
