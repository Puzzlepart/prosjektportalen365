import { truncateString } from 'pp365-shared-library/lib/util/truncateString'
import { format, getContrastRatio, useFocusContentProps } from 'pp365-shared-library'
import strings from 'ProjectWebPartsStrings'
import { HTMLProps, useContext, useEffect, useRef, useState } from 'react'
import { ProjectPhasesContext } from '../context'
import { isShownAsDecisionPoint } from '../decisionPoint'
import { OPEN_POPOVER } from '../reducer'
import styles from './ProjectPhase.module.scss'
import { IProjectPhaseProps } from './types'
import { PopoverProps, useId } from '@fluentui/react-components'
import pSBC from 'shade-blend-color'
import { hslToHex, hexToHsl } from 'colors-convert'

/**
 * The stylesheet's colours for a phase without a colour of its own, by phase level: the phase, a
 * phase under the pointer, the current phase, and the current phase under the pointer. The phases
 * are light with black text and the current phase dark with white text, each 4.5:1 or more
 * (#1788, chosen over dark phases throughout).
 */
const DEFAULT_PHASE_COLORS: Record<string, [string, string, string, string]> = {
  project: ['#89ce87', '#54b054', '#336f33', '#2c5f2c'],
  portfolio: ['#9dceee', '#64addb', '#226894', '#1e597f'],
  end: ['#f0c993', '#f09440', '#994f0c', '#83440a']
}

/**
 * The stylesheet's colours for a decision point without a colour of its own: at rest, under the
 * pointer, current, and current under the pointer. Teal, between the project phases' green and
 * the portfolio phases' blue: light with black text and dark with white text, each 4.5:1 or more.
 */
export const DEFAULT_DECISION_POINT_COLORS: [string, string, string, string] = [
  '#8fd6cf',
  '#5dbfb6',
  '#17706a',
  '#125c57'
]

/**
 * The longest name a decision point's shape holds between its notch and its point. A longer name
 * is shown by the term's letter (`PhaseLetter`) in the shape, and in full in its popover.
 */
const DECISION_POINT_NAME_MAX_LENGTH = 5

/**
 * The text colour on a phase: white where it reads 4.5:1 on every colour the phase takes, at rest
 * and under the pointer, otherwise black or white, whichever reads better on the worst of them
 * (WCAG 1.4.3). The stylesheet uses it for the phase's name, its sub text and its focus ring.
 *
 * @param backgrounds The colours the phase takes
 */
function phaseTextColor(backgrounds: string[]): string {
  const worst = (color: string) =>
    Math.min(...backgrounds.map((background) => getContrastRatio(color, background) ?? 21))
  if (worst('#ffffff') >= 4.5) return '#ffffff'
  return worst('#000000') >= worst('#ffffff') ? '#000000' : '#ffffff'
}

/**
 * The text of a phase's sub text, which is HTML (the selector sets it as such), for its `title`:
 * the markup and entities left out. Parsed in an inert document, which runs no script and loads no
 * image.
 *
 * @param html The sub text
 */
function textOfHtml(html: string): string {
  return new DOMParser().parseFromString(html, 'text/html').body.textContent?.trim() ?? ''
}

/** Derives phase appearance, accessible text and popover behavior from phase and selector state. */
export function useProjectPhase(props: IProjectPhaseProps) {
  const context = useContext(ProjectPhasesContext)
  const targetRef = useRef<HTMLLIElement>()
  const titleId = useId('project-phase-title')
  const descriptionId = useId('project-phase-description')
  // The popover starts with the phase's name and texts: it opens with the focus on its content,
  // not on its first link (Puzzlepart/prosjektportalen365-testing#132).
  const focusContent = useFocusContentProps()
  // A term marked as a decision point is drawn in a shape of its own, unless the web part is set
  // not to: then it is a phase like the others.
  const isDecisionPoint = isShownAsDecisionPoint(context.props, props.phase)
  const classNames = [isDecisionPoint ? styles.decisionPoint : styles.projectPhase]
  const isCurrentPhase = props.phase.id === context.state.phase?.id
  const [open, setOpen] = useState(false)
  const phasesLength = context.state.data.phases.filter(
    (phase) => phase.properties.ShowOnFrontpage === 'true'
  ).length

  if (isCurrentPhase) classNames.push(styles.isCurrentPhase)
  // A row too narrow for its steps with their sub texts shows every step by its name only.
  if (context.namesOnly) classNames.push(styles.namesOnly)

  // The arrows' ends and the level's colour belong to the phases, and so does a smallest width in
  // a row that has decision points, which is the row with the most steps to share its width.
  if (!isDecisionPoint) {
    const amongDecisionPoints = context.state.data.phases.some(
      (phase) => phase.isVisible && isShownAsDecisionPoint(context.props, phase)
    )
    if (amongDecisionPoints) classNames.push(styles.amongDecisionPoints)
    if (context.props.useStartArrow) classNames.push(styles.useStartArrow)
    if (context.props.useEndArrow) classNames.push(styles.useEndArrow)
    if (props.phase.properties.PhaseLevel) {
      const className = props.phase.properties.PhaseLevel.toLowerCase()
      classNames.push(styles[className])
    }
  }

  // A decision point shows its name in its shape, or its letter where the name is longer than
  // the shape holds. It is named by its whole name and what it is, the name first, so the text
  // shown is where the name starts (WCAG 2.5.3).
  const decisionPointName =
    props.phase.name.length > DECISION_POINT_NAME_MAX_LENGTH ? props.phase.letter : props.phase.name
  const decisionPointLabel = format(strings.Aria.DecisionPointLabel, props.phase.name)

  const subText = props.phase.subText ?? ''
  const shownSubText = truncateString(subText, context.props.subTextTruncateLength ?? 50)
  // A title only where the sub text is cut short («…»), with the whole of it: one equal to the
  // text shown was read twice by NVDA (Puzzlepart/prosjektportalen365-testing#126).
  const subTextProps: HTMLProps<HTMLSpanElement> = {
    hidden: !context.props.showSubText,
    className: styles.subText,
    title: shownSubText !== subText ? textOfHtml(subText) : undefined,
    dangerouslySetInnerHTML: { __html: shownSubText }
  }

  const handleOpenChange: PopoverProps['onOpenChange'] = (e, data) => {
    setOpen(data.open || false)
    context.dispatch(OPEN_POPOVER({ phase: props.phase, target: targetRef.current }))
  }

  const altPadding = {
    paddingRight: '.125em',
    paddingLeft: '.125em'
  }

  const phaseColor = props.phase.properties.PhaseColor

  const adjustColor = (hex: string, saturation: number, darken: number) => {
    if (!hex) return
    const hslColor = hexToHsl(pSBC(darken, hex))

    if (hslColor.s === 0) {
      return hslToHex({ ...hslColor, l: hslColor.l - 0.1 })
    }

    hslColor.s = saturation
    return hslToHex(hslColor)
  }

  const level = props.phase.properties.PhaseLevel?.toLowerCase()
  const defaultColors = isDecisionPoint
    ? DEFAULT_DECISION_POINT_COLORS
    : (DEFAULT_PHASE_COLORS[level] ?? DEFAULT_PHASE_COLORS.project)
  const currentColor = adjustColor(phaseColor, 40, -0.25)
  const currentHoverColor = adjustColor(phaseColor, 42, -0.45)
  // A phase of the customer's own colour takes its current colour under the pointer, as before; the
  // default phases a darker shade of their own light colour. Whether a customer's colours read is
  // the customer's to judge; the text takes black or white by the contrast either way.
  const hoverColor = currentColor
  const backgrounds = isCurrentPhase
    ? [currentColor ?? defaultColors[2], currentHoverColor ?? defaultColors[3]]
    : [phaseColor ?? defaultColors[0], hoverColor ?? defaultColors[1]]

  const customPhaseColor = {
    '--font-color': phaseTextColor(backgrounds),
    '--phase-color': phaseColor,
    '--phase-hover-color': hoverColor,
    '--phase-current-color': currentColor,
    '--phase-current-hover-color': currentHoverColor
  }

  useEffect(() => {
    if (context.state.popover === null) {
      setOpen(false)
    }
  }, [context.state.popover])

  return {
    targetRef,
    handleOpenChange,
    open,
    className: classNames.join(' '),
    subTextProps,
    context,
    phasesLength,
    isCurrentPhase,
    isDecisionPoint,
    decisionPointName,
    decisionPointLabel,
    altPadding,
    customPhaseColor,
    titleId,
    descriptionId,
    focusContent
  } as const
}
