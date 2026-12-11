import { createFluentIcon } from '@fluentui/react-icons'

/**
 * The phase selector's arrow as an icon, for a tag that holds a project's phase: a notch to the
 * left and a point to the right. Fluent has no icon of that shape. It has the form of the arrow
 * on the project card (`PhaseMark`): 36 wide to 28 high, the notch and the point a sixth as deep
 * as the arrow is high. Drawn on Fluent's 20 px grid, with its upper and lower edge on whole
 * pixels at a tag's 16 px, and sized and coloured as Fluent's own icons are.
 */
export const PhaseArrowFilled = createFluentIcon('PhaseArrowFilled', '1em', [
  'M2 3.75H15.92L18 10L15.92 16.25H2L4.08 10Z'
])
