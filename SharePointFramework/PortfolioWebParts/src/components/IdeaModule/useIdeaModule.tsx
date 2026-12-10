import React from 'react'
import { AccordionToggleEventHandler, Tooltip, useId, Hamburger } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import { IdeaPhase, IIdeaModuleHashState, IIdeaModuleNotice, IIdeaModuleProps } from './types'
import { useIdeaModuleState } from './useIdeaModuleState'
import { useIdeaModuleDataFetch } from './useIdeaModuleDataFetch'
import { DataSource, format, ListItemView, parseUrlHash, setUrlHash } from 'pp365-shared-library'
import _ from 'lodash'
import { RefObject, useEffect, useMemo, useRef, useState } from 'react'
import styles from './IdeaModule.module.scss'
import { SELECT_IDEA, SELECT_VIEW, SET_ERROR } from './reducer'
import {
  DECISION_FIELDS,
  getIdeaPhase,
  pickColumns,
  PROCESSING_FIELDS,
  RECOMMENDATION_FIELDS,
  REGISTRATION_FIELDS
} from './ideaFlow'

/** The screens on which the menu leaves the ideas no room beside it. */
export const NARROW_SCREEN_QUERY = '(max-width: 480px)'

/**
 * Whether the screen is narrow (`NARROW_SCREEN_QUERY`).
 */
function isNarrowScreen() {
  return !!window.matchMedia?.(NARROW_SCREEN_QUERY).matches
}

/**
 * Coordinate the process shown, idea selection, URL state, responsive navigation and status
 * rendering.
 */
export function useIdeaModule(props: IIdeaModuleProps) {
  const { state, dispatch } = useIdeaModuleState()
  const fluentProviderId = useId('fp-idea-module')

  useIdeaModuleDataFetch(props, dispatch)

  const process = state.processes.find((p) => p.id === state.selectedProcessId)
  const processData = process ? state.processData[process.id] : undefined
  const list = processData?.list
  const ideas = list?.listItems ?? []
  const views: DataSource[] = props.configuration?.views ?? []

  /**
   * What the module shows in place of the ideas, when it has none to show: why, and what to do.
   */
  const notice = useMemo<IIdeaModuleNotice>(() => {
    if (state.loading) return null
    if (state.loadError) {
      return { title: state.loadError.title, text: state.loadError.message, intent: 'error' }
    }
    if (!process) {
      return {
        title: strings.Idea.NoProcessesTitle,
        text: format(strings.Idea.NoProcessesText, props.ideaConfigurationList),
        intent: 'info'
      }
    }
    if (processData?.failed) {
      return {
        title: strings.Idea.ProcessListErrorTitle,
        text: format(strings.Idea.ListNotReadableText, process.listTitle),
        intent: 'error'
      }
    }
    if (!process.isMoved) {
      return {
        title: strings.Idea.NotMovedTitle,
        text: format(strings.Idea.NotMovedText, process.title),
        intent: 'info',
        legacyLists: processData?.legacyLists ?? [],
        adminText: props.isSiteAdmin ? strings.Idea.NotMovedAdminText : undefined
      }
    }
    return null
  }, [state.loading, state.loadError, process, processData, props.isSiteAdmin])

  /**
   * The fragment for the process shown, with the idea or the view. The first process is left
   * out, so a hub with one process keeps the addresses it had.
   *
   * @param target The idea or the view
   */
  const hashFor = (target: Omit<IIdeaModuleHashState, 'process'>): IIdeaModuleHashState =>
    process && process !== state.processes[0] ? { process: process.id, ...target } : target

  const getSelectedView = () => {
    const hashState = parseUrlHash()

    if (hashState.has('ideaId')) {
      return
    }

    if (state.selectedView && state.selectedView?.id === hashState.get('viewId')) {
      return
    }

    const viewIdUrlParam = new URLSearchParams(document.location.search).get('viewId')

    let selectedView: DataSource = null

    if (viewIdUrlParam) {
      selectedView = _.find(views, (view) => view.id.toString() === viewIdUrlParam)
    } else if (hashState.has('viewId')) {
      selectedView = _.find(views, (view) => view.id === hashState.get('viewId'))
    } else {
      selectedView = _.first(views)
    }

    if (!selectedView) {
      dispatch(
        SET_ERROR({
          title: strings.NoViewFoundTitle,
          message: strings.Idea.NoViewFoundErrorMessage
        })
      )
      return
    }

    setUrlHash(hashFor({ viewId: selectedView.id.toString() }))
    dispatch(SELECT_VIEW(selectedView))
  }

  const getSelectedIdea = () => {
    const hashState = parseUrlHash()

    if (hashState.has('viewId')) {
      return
    }

    if (state.selectedIdea && state.selectedIdea.item.Id === hashState.get('ideaId')) {
      return
    }

    const ideaIdUrlParam = new URLSearchParams(document.location.search).get('ideaId')
    let selectedIdea: Record<string, any> = null

    if (ideaIdUrlParam) {
      selectedIdea = _.find(ideas, (idea) => idea.Id.toString() === ideaIdUrlParam)
    } else if (hashState.has('ideaId')) {
      selectedIdea = _.find(ideas, (idea) => idea.Id === hashState.get('ideaId'))
    } else {
      selectedIdea = _.first(ideas)
    }

    if (!selectedIdea) {
      dispatch(
        SET_ERROR({
          title: strings.Idea.NoIdeaFoundTitle,
          message: strings.Idea.NoIdeaFoundErrorMessage
        })
      )
      return
    }

    setUrlHash(hashFor({ ideaId: selectedIdea.Id.toString() }))
    dispatch(SELECT_IDEA({ item: selectedIdea, phase: getIdeaPhase(selectedIdea, process) }))
  }

  const [openItems, setOpenItems] = useState(['registration'])
  // On a narrow screen the menu, 340 px, took the whole width and left the ideas none: there it
  // starts closed (WCAG 1.4.10).
  const [isOpen, setIsOpen] = useState(() => !isNarrowScreen())

  // The menu's button goes with the menu, and the one beside the content comes as it closes: a
  // toggle gives the focus to the button that takes the other's place (WCAG 2.4.3).
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const contentButtonRef = useRef<HTMLButtonElement>(null)
  const isToggled = useRef(false)
  useEffect(() => {
    if (!isToggled.current) return
    isToggled.current = false
    const button = isOpen ? menuButtonRef.current : contentButtonRef.current
    button?.focus()
  }, [isOpen])

  // The window can narrow after the page has loaded, as when it is zoomed: the menu closes then
  // too. Where the focus was in it, the focus goes to the button beside the content.
  useEffect(() => {
    const query = window.matchMedia?.(NARROW_SCREEN_QUERY)
    if (!query?.addEventListener) return
    const onChange = (event: { matches: boolean }) => {
      if (!event.matches) return
      const menu = menuButtonRef.current?.closest('.fui-NavDrawer')
      isToggled.current = !!menu?.contains(document.activeElement)
      setIsOpen(false)
    }
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  /**
   * Closes the menu once an idea or the overview is chosen from it on a narrow screen, where the
   * menu covers what was chosen. The focus goes to the button beside the content.
   */
  const closeMenuOnNarrowScreen = () => {
    if (!isOpen || !isNarrowScreen()) return
    isToggled.current = true
    setIsOpen(false)
  }

  /**
   * Opens the overview in its first view, from the menu.
   */
  const openOverview = () => {
    const view = _.first(views)
    setUrlHash(hashFor(view ? { viewId: view.id.toString() } : {}))
    getSelectedView()
    closeMenuOnNarrowScreen()
  }

  /**
   * Opens an idea, from the menu.
   *
   * @param idea The idea's row
   */
  const openIdea = (idea: Record<string, any>) => {
    setUrlHash(hashFor({ ideaId: idea.Id.toString() }))
    getSelectedIdea()
    closeMenuOnNarrowScreen()
  }

  const handleToggle: AccordionToggleEventHandler<string> = (event, data) => {
    setOpenItems(data.openItems)
  }

  /** The registered ideas, and those in processing or approved, for the menu's two groups. */
  const ideaGroups = useMemo(() => {
    const isRegistered = (idea: Record<string, any>) =>
      getIdeaPhase(idea, process) === IdeaPhase.Registration
    return {
      registered: process ? ideas.filter(isRegistered) : [],
      inProcessing: process ? ideas.filter((idea) => !isRegistered(idea)) : []
    }
  }, [ideas, process])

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

  /**
   * The button that shows or hides the navigation menu, named by its tooltip.
   *
   * @param ref The menu's button or the one beside the content
   */
  const renderHamburger = (ref: RefObject<HTMLButtonElement>) => {
    return (
      <Tooltip content={strings.Idea.NavigationMenuLabel} relationship='label'>
        <Hamburger
          ref={ref}
          aria-expanded={isOpen}
          onClick={() => {
            isToggled.current = true
            setIsOpen(!isOpen)
          }}
        />
      </Tooltip>
    )
  }

  const renderStatus = () => {
    const { item, phase } = state.selectedIdea
    const isInProcessing = phase !== IdeaPhase.Registration
    const choices = isInProcessing ? process.processing : process.registration
    const valueOf = (key: string) => choices.find((choice) => choice.key === key)?.recommendation

    const statusStyles = {
      [valueOf('approve')]: {
        backgroundColor: 'var(--colorPaletteLightGreenBackground1)',
        borderColor: 'var(--colorPaletteLightGreenBorder1)'
      },
      [valueOf('consideration')]: {
        backgroundColor: 'var(--colorPaletteYellowBackground1)',
        borderColor: 'var(--colorPaletteYellowBorder1)'
      },
      [valueOf('reject')]: {
        backgroundColor: 'var(--colorPaletteRedBackground1)',
        borderColor: 'var(--colorPaletteRedBorder1)'
      }
    }

    const statusValue = isInProcessing ? item.GtIdeaDecision : item.GtIdeaRecommendation

    const backgroundColor =
      statusStyles[statusValue]?.backgroundColor || 'var(--colorNeutralBackground2)'
    const borderColor = statusStyles[statusValue]?.borderColor || 'var(--colorNeutralBackground4)'

    return (
      <div
        className={styles.statusSection}
        style={{ backgroundColor, border: `1px solid ${borderColor}` }}
      >
        <h3 className={styles.statusTitle}>{strings.Idea.StatusTitle}</h3>
        <div className={styles.fields}>
          <ListItemView
            item={item}
            columns={isInProcessing ? columns.decision : columns.recommendation}
            showTitle={false}
          />
        </div>
      </div>
    )
  }

  useEffect(() => {
    if (!state.loading && list) {
      const hashState = parseUrlHash()

      if (hashState.has('ideaId')) {
        getSelectedIdea()
      } else {
        getSelectedView()
      }
    }
  }, [state.loading, state.selectedIdea, state.selectedView])

  return {
    state,
    dispatch,
    process,
    notice,
    ideaGroups,
    columns,
    getSelectedIdea,
    getSelectedView,
    openOverview,
    openIdea,
    renderHamburger,
    menuButtonRef,
    contentButtonRef,
    renderStatus,
    handleToggle,
    isOpen,
    closeMenuOnNarrowScreen,
    openItems,
    fluentProviderId
  }
}
