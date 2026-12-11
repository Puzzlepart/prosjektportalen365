import { createFluentIcon } from '@fluentui/react-icons'

/**
 * The phase selector's arrow as an icon, for a tag that holds a project's phase: a notch to the
 * left and a point to the right. Fluent has no icon of that shape. Drawn on Fluent's 20 px grid,
 * and sized and coloured as Fluent's own icons are.
 */
export const PhaseArrowFilled = createFluentIcon('PhaseArrowFilled', '1em', [
  'M2 5.5H13.5L17.5 10L13.5 14.5H2L5 10Z'
])
