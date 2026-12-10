import { AccordionToggleEventHandler } from '@fluentui/react-components'
import { CSSProperties, useMemo, useState } from 'react'
import { useIdeaModuleContext } from '../context'
import {
  DECISION_FIELDS,
  pickColumns,
  PROCESSING_FIELDS,
  RECOMMENDATION_FIELDS,
  REGISTRATION_FIELDS
} from '../ideaFlow'
import { IdeaPhase } from '../types'

/** The status section's colours for an approval, a consideration and a rejection. */
const STATUS_COLOURS: Record<string, Pick<CSSProperties, 'backgroundColor' | 'borderColor'>> = {
  approve: {
    backgroundColor: 'var(--colorPaletteLightGreenBackground1)',
    borderColor: 'var(--colorPaletteLightGreenBorder1)'
  },
  consideration: {
    backgroundColor: 'var(--colorPaletteYellowBackground1)',
    borderColor: 'var(--colorPaletteYellowBorder1)'
  },
  reject: {
    backgroundColor: 'var(--colorPaletteRedBackground1)',
    borderColor: 'var(--colorPaletteRedBorder1)'
  }
}

/**
 * Component logic hook for `IdeaPage`: the open idea's fields in the groups of the content type
 * «Idé», the registration folded away once the idea is in processing, and the status section's
 * fields and colour, from the recommendation while the idea is registered and from the decision
 * after.
 */
export function useIdeaPage() {
  const context = useIdeaModuleContext()
  const { idea, process, list, props } = context
  const [openItems, setOpenItems] = useState(['registration'])

  const handleToggle: AccordionToggleEventHandler<string> = (_event, data) => {
    setOpenItems(data.openItems as string[])
  }

  /** The open idea's fields, in the groups the idea page shows, as the list's columns. */
  const columns = useMemo(() => {
    const listColumns = list?.listColumns ?? []
    return {
      registration: pickColumns(listColumns, REGISTRATION_FIELDS, props.hiddenRegFields),
      processing: pickColumns(listColumns, PROCESSING_FIELDS, props.hiddenProcFields),
      recommendation: pickColumns(listColumns, RECOMMENDATION_FIELDS),
      decision: pickColumns(listColumns, DECISION_FIELDS)
    }
  }, [list, props.hiddenRegFields, props.hiddenProcFields])

  if (!idea) return { idea, columns, openItems, handleToggle } as const

  const isInProcessing = idea.phase !== IdeaPhase.Registration
  const choices = isInProcessing ? process.processing : process.registration
  const statusValue = isInProcessing ? idea.item.GtIdeaDecision : idea.item.GtIdeaRecommendation
  // A decision «Godkjent og synkronisert» is no choice of the process, but approves (D36).
  const statusKey =
    idea.phase === IdeaPhase.Provisioned
      ? 'approve'
      : choices.find((choice) => choice.recommendation === statusValue)?.key
  const colours = STATUS_COLOURS[statusKey] ?? {
    backgroundColor: 'var(--colorNeutralBackground2)',
    borderColor: 'var(--colorNeutralBackground4)'
  }

  return {
    idea,
    columns,
    openItems,
    handleToggle,
    isInProcessing,
    statusColumns: isInProcessing ? columns.decision : columns.recommendation,
    statusStyle: {
      backgroundColor: colours.backgroundColor,
      border: `1px solid ${colours.borderColor}`
    } as CSSProperties
  } as const
}
