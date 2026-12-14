import { useId } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import { FluentIconName, format } from 'pp365-shared-library'
import { MouseEvent } from 'react'
import { useIdeaModuleContext } from '../context'
import { isPlainClick } from '../ideaLocation'
import { OPEN_FORM } from '../reducer'
import { IIdeaModuleLocation } from '../types'

/**
 * A card on the start page: a link to a view of the ideas or to a process, or the button that
 * opens the registration.
 */
export interface IIdeaCard {
  key: string
  title: string

  /**
   * What the card holds, read after its name: «Ideer uten anbefaling…».
   */
  description?: string

  /**
   * How many ideas the card leads to, as text: «3 ideer».
   */
  countText?: string

  iconName: FluentIconName

  /**
   * The card's address, so it can open in a new tab too. A card without one is a button.
   */
  href?: string

  /**
   * Opens what the card leads to, in the module, on a plain click.
   */
  onClick: (event: MouseEvent<HTMLElement>) => void

  /**
   * The id of the description, which describes the card's link.
   */
  descriptionId: string
}

/**
 * How many ideas, as text: «1 idé», «3 ideer».
 *
 * @param count The number
 */
export function getIdeaCountText(count: number): string {
  return count === 1 ? strings.Idea.IdeaCountOne : format(strings.Idea.IdeaCountOther, count)
}

/**
 * Component logic hook for `IdeaStartPage`: with several processes and none chosen, a card per
 * process the user can pick, each with its number of ideas; otherwise the process's heading and
 * sentence (from its settings, else the module's own), «Registrer ny idé» for a user who can add
 * to the list, and a card per view the user has (D35), with the way to change the process and
 * the switch to open in the overview (D15).
 */
export function useIdeaStartPage() {
  const context = useIdeaModuleContext()
  const idPrefix = useId('idea-card')
  const { process } = context

  /**
   * A card's link: its address, and a plain click that shows it in the module.
   *
   * @param target Where the card leads
   * @param open Opens it
   */
  const linkTo = (target: IIdeaModuleLocation, open: () => void) => ({
    href: context.hrefFor(target),
    onClick: (event: MouseEvent<HTMLElement>) => {
      if (!isPlainClick(event)) return
      event.preventDefault()
      open()
    }
  })

  const choices = {
    openInOverview: !!context.choices.openInOverview,
    setOpenInOverview: context.setOpenInOverview,
    changeProcess: context.changeProcess
  }

  if (!process) {
    return {
      ...choices,
      heading: strings.Idea.ProcessPickerHeading,
      intro: strings.Idea.ProcessPickerIntro,
      cards: context.pickableProcesses.map<IIdeaCard>((picked) => {
        const list = context.state.processData[picked.id]?.list
        return {
          key: `process${picked.id}`,
          title: picked.title,
          // A pair not moved yet has no ideas to count: its card says so.
          description: list ? undefined : strings.Idea.ProcessNotMovedDescription,
          countText: list ? getIdeaCountText(list.listItems.length) : undefined,
          iconName: 'Lightbulb',
          descriptionId: `${idPrefix}-process${picked.id}`,
          ...linkTo({ processId: picked.id }, () => context.chooseProcess(picked.id))
        }
      }),
      isPicker: true,
      canChangeProcess: false,
      settings: undefined
    } as const
  }

  return {
    ...choices,
    heading: process.description?.startHeading || strings.Idea.StartPageHeading,
    intro: process.description?.startIntro || strings.Idea.StartPageIntro,
    cards: [
      // For a user who can add to the list: the registration, in the shared form (slice 6).
      ...(context.permissions.canAdd
        ? [
            {
              key: 'register',
              title: strings.Idea.RegisterCardTitle,
              description: strings.Idea.RegisterCardDescription,
              iconName: 'Add',
              descriptionId: `${idPrefix}-register`,
              onClick: () => context.dispatch(OPEN_FORM({}))
            } satisfies IIdeaCard
          ]
        : []),
      ...context.views.map<IIdeaCard>(({ view, ideas }) => {
        const target = { processId: process.id, view: view.key }
        return {
          key: view.key,
          title: view.title,
          description: view.description,
          countText: getIdeaCountText(ideas.length),
          iconName: view.iconName,
          descriptionId: `${idPrefix}-${view.key}`,
          ...linkTo(target, () => context.navigate(target))
        }
      })
    ],
    isPicker: false,
    canChangeProcess: context.pickableProcesses.length > 1,
    // The process's settings, for a site administrator (R1, D16).
    settings: context.props.isSiteAdmin
      ? linkTo({ processId: process.id, view: 'settings' }, () =>
          context.navigate({ processId: process.id, view: 'settings' })
        )
      : undefined
  } as const
}
