import { Hamburger, Tooltip, useId } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import resource from 'SharedResources'
import {
  format,
  NAVIGATION_FOCUS_ATTRIBUTE,
  sortAlphabetically,
  useColumnRenderComponentRegistry,
  useListItemActions,
  useNavigationFocus,
  useNotify
} from 'pp365-shared-library'
import React, {
  MouseEvent,
  RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react'
import { IIdeaModuleContext } from './context'
import { CONTENT_MENU_FOCUS_TARGET } from './focusTargets'
import { getIdeaPhase, getIdeaStage, getPhaseName, IDEA_STAGES } from './ideaFlow'
import {
  getLocationHash,
  getPickableProcesses,
  isPlainClick,
  readLocation,
  resolveLocation
} from './ideaLocation'
import { IIdeaModuleChoices, readChoices, writeChoices } from './ideaModuleStorage'
import { getAvailableViews, IIdeaViewEntry } from './ideaViews'
import { NAVIGATE } from './reducer'
import { IdeaStage, IIdea, IIdeaModuleLocation, IIdeaModuleNotice, IIdeaModuleProps } from './types'
import { useIdeaModuleDataFetch } from './useIdeaModuleDataFetch'
import { useIdeaModuleState } from './useIdeaModuleState'

/**
 * Where an opened view or process takes the focus (`useNavigationFocus`): the menu's current view
 * while the menu is open (Fluent's menu is a `div` with the role, not a `nav`), its button beside
 * the content while it is closed, and on the start page its heading.
 */
const NAVIGATION_FOLDER_FOCUS = [
  '[role="navigation"] [aria-current="page"]',
  `[${CONTENT_MENU_FOCUS_TARGET}]`,
  `[${NAVIGATION_FOCUS_ATTRIBUTE}]`
].join(', ')

/**
 * Where the module is, as a list's folders for `useNavigationFocus`: the loading at the root, a
 * process's start page (and its settings and notices) below it, and a view of its ideas below that.
 * A view's key is its card's or queue's on the start page (`all`), which takes the focus back.
 *
 * @param page What the module shows
 * @param processId The process shown
 * @param viewKey The view shown
 */
export function getNavigationFolder(
  page: IdeaModulePage,
  processId?: number,
  viewKey?: string
): string {
  if (!processId || page === 'loading') return ''
  const processFolder = `process${processId}`
  return page === 'view' && viewKey ? `${processFolder}/${viewKey}` : processFolder
}

/** The screens on which the menu leaves the ideas no room beside it. */
export const NARROW_SCREEN_QUERY = '(max-width: 480px)'

/**
 * Whether the screen is narrow (`NARROW_SCREEN_QUERY`).
 */
function isNarrowScreen() {
  return !!window.matchMedia?.(NARROW_SCREEN_QUERY).matches
}

/**
 * What the module shows: the loading, a message, a process's start page, a view, or a process's
 * settings for a site administrator (D16).
 */
export type IdeaModulePage = 'loading' | 'notice' | 'start' | 'view' | 'settings'

/** A phase in the menu, or the rejected last in it (D98), with the open view's ideas there. */
export interface IIdeaMenuGroup {
  stage: IdeaStage
  name: string
  ideas: Record<string, any>[]
}

/**
 * Coordinate the processes, what is open and its address, what the user chose on this device,
 * the menu of the open view's ideas and its responsive behaviour.
 */
export function useIdeaModule(props: IIdeaModuleProps) {
  const { state, dispatch } = useIdeaModuleState()
  const fluentProviderId = useId('fp-idea-module')
  const [choices, setChoices] = useState<IIdeaModuleChoices>(() =>
    readChoices(props.webAbsoluteUrl)
  )

  const [overviewOrder, setOverviewOrder] = useState<number[]>()

  useIdeaModuleDataFetch(props, dispatch, state.reload)
  // The cell types, before an idea opened by its address shows who reported it.
  useColumnRenderComponentRegistry()

  const pickableProcesses = useMemo(
    () => getPickableProcesses(state.processes, state.processData),
    [state.processes, state.processData]
  )
  const namesProcess = state.processes.length > 1
  const process = state.processes.find((p) => p.id === state.location.processId)
  const processData = process ? state.processData[process.id] : undefined
  const list = processData?.list
  const permissions = processData?.permissions ?? { canAdd: false, isProcessor: false }
  const { isProcessor } = permissions
  const userId: number = props.pageContext?.legacyPageContext?.userId

  // Adding, editing and deleting ideas: the shared item hook, whose deletion asks in the library's
  // dialog and whose outcome is told in the module's toaster.
  const toasterId = useId('idea-module-toaster')
  const notify = useNotify(toasterId)
  const itemActions = useListItemActions({
    web: props.sp?.web,
    listName: process?.listTitle,
    notify
  })
  // An approved idea's row in Prosjektdata, made and saved through the same hook (D39).
  const projectDataActions = useListItemActions({
    web: props.sp?.web,
    listName: resource.Lists_ProjectData_Title,
    notify
  })

  /** The views the user has of the process, each with the ideas it holds. */
  const views = useMemo<IIdeaViewEntry[]>(() => {
    if (!process || !list) return []
    const viewContext = { process, userId }
    return getAvailableViews(isProcessor).map((view) => ({
      view,
      ideas: list.listItems.filter((item) => view.includes(item, viewContext))
    }))
  }, [process, list, isProcessor, userId])

  // A view the user does not have (a queue in a link from a processor), or an idea without a
  // view, shows in «Alle ideer».
  const findView = (location: IIdeaModuleLocation) =>
    views.find((entry) => entry.view.key === location.view) ??
    (location.view || location.ideaId ? views.find((entry) => entry.view.key === 'all') : undefined)
  const { ideaId } = state.location
  const view = findView(state.location)

  // An idea opened from its view's overview keeps the overview behind it, so the way back finds the
  // search, the filters, the sort, the grouping, the widths and the scroll as they were.
  const openedFrom = state.openedFrom?.processId === process?.id ? state.openedFrom : undefined
  const openedFromView = openedFrom && findView(openedFrom)
  const hasOverview = !!view && (!ideaId || openedFromView === view)

  const idea = useMemo<IIdea>(() => {
    const item = ideaId && list?.listItems.find((row) => row.Id === ideaId)
    return item
      ? { item, phase: getIdeaPhase(item, process), stage: getIdeaStage(item, process) }
      : undefined
  }, [ideaId, list, process])

  const hrefFor = useCallback(
    (target: IIdeaModuleLocation) => getLocationHash(target, namesProcess),
    [namesProcess]
  )

  /**
   * Shows a location and puts it in the address, so the browser's back button and a reload come
   * back to it.
   */
  const navigate = useCallback(
    (target: IIdeaModuleLocation) => {
      const hash = getLocationHash(target, namesProcess)
      if (window.location.hash !== hash) window.location.hash = hash
      dispatch(
        NAVIGATE(
          resolveLocation(
            target,
            pickableProcesses,
            readChoices(props.webAbsoluteUrl),
            false,
            state.processes
          )
        )
      )
    },
    [namesProcess, pickableProcesses, props.webAbsoluteUrl, state.processes]
  )

  // The browser's back and forward buttons, and an address changed by hand.
  useEffect(() => {
    if (state.loading) return undefined
    const onHashChange = () =>
      dispatch(
        NAVIGATE(
          resolveLocation(
            readLocation(),
            pickableProcesses,
            readChoices(props.webAbsoluteUrl),
            false,
            state.processes
          )
        )
      )
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [state.loading, pickableProcesses, props.webAbsoluteUrl, state.processes])

  const chooseProcess = useCallback(
    (processId: number) => {
      setChoices(writeChoices(props.webAbsoluteUrl, { processId }))
      navigate({ processId })
    },
    [navigate, props.webAbsoluteUrl]
  )

  const setOpenInOverview = useCallback(
    (openInOverview: boolean) => setChoices(writeChoices(props.webAbsoluteUrl, { openInOverview })),
    [props.webAbsoluteUrl]
  )

  /**
   * What the module shows in place of the ideas, when it has none to show: why, and what to do.
   */
  const notice = useMemo<IIdeaModuleNotice>(() => {
    if (state.loading) return null
    if (state.loadError) {
      return { title: state.loadError.title, text: state.loadError.message, intent: 'error' }
    }
    if (state.processes.length === 0) {
      return {
        title: strings.Idea.NoProcessesTitle,
        text: format(strings.Idea.NoProcessesText, props.ideaConfigurationList),
        intent: 'info'
      }
    }
    // No process the user can read: the first one says why.
    const shown = process ?? (pickableProcesses.length === 0 ? state.processes[0] : undefined)
    if (!shown) return null
    const shownData = state.processData[shown.id]
    if (shownData?.failed) {
      return {
        title: strings.Idea.ProcessListErrorTitle,
        text: format(strings.Idea.ListNotReadableText, shown.listTitle),
        intent: 'error',
        // A site administrator corrects the process's list in its settings (D43).
        settingsProcessId: props.isSiteAdmin && shown.isMoved ? shown.id : undefined
      }
    }
    if (!shown.isMoved) {
      return {
        title: strings.Idea.NotMovedTitle,
        text: format(strings.Idea.NotMovedText, shown.title),
        intent: 'info',
        legacyLists: shownData?.legacyLists ?? [],
        adminText: props.isSiteAdmin ? strings.Idea.NotMovedAdminText : undefined
      }
    }
    return null
  }, [state, process, pickableProcesses, props.isSiteAdmin])

  // «Tilbake» on an idea's page: to the start page for an idea opened there, else to the overview.
  const isFromStart = !!openedFrom && !openedFromView
  const back =
    view && ideaId
      ? {
          target: { processId: process.id, view: isFromStart ? undefined : view.view.key },
          description: isFromStart
            ? strings.Idea.BackToStartText
            : format(strings.Idea.BackToViewText, view.view.title)
        }
      : undefined

  let page: IdeaModulePage = 'view'
  if (state.loading) page = 'loading'
  // A process's settings show even when its list cannot be read, to correct it (D43); a process not
  // moved yet has none, as its row is for the move.
  else if (process?.isMoved && state.location.view === 'settings' && props.isSiteAdmin) {
    page = 'settings'
  } else if (notice) page = 'notice'
  else if (!view) page = 'start'

  // A view, a process or an idea opened from a link replaces the link, which dropped the focus to
  // the page's start (WCAG 2.4.3): the new view takes it, and going back the link left does. Only
  // then, so the menu, which stays, keeps it on the link the user chose, and the module leaves it
  // alone as the page loads.
  const containerRef = useRef<HTMLDivElement>(null)
  useNavigationFocus(
    {
      isItemOpen: page === 'view' && !!state.location.ideaId,
      itemKey: state.location.ideaId ? String(state.location.ideaId) : undefined,
      folderPath: getNavigationFolder(page, process?.id, view?.view.key)
    },
    containerRef,
    { onlyWhenLost: true, folderFocusSelector: NAVIGATION_FOLDER_FOCUS }
  )

  /** The open view's ideas in the menu, by phase and the rejected last, each group's by title. */
  const menuGroups = useMemo<IIdeaMenuGroup[]>(() => {
    if (!view) return []
    return IDEA_STAGES.map((stage) => ({
      stage,
      name: getPhaseName(stage),
      ideas: view.ideas
        .filter((item) => getIdeaStage(item, process) === stage)
        .sort((a, b) => sortAlphabetically(a, b, true, 'Title'))
    })).filter((group) => group.ideas.length > 0)
  }, [view, process])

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
   * Opens a location from the menu. On a narrow screen, where the menu covers what was chosen,
   * the menu closes and the focus goes to the button beside the content.
   *
   * @param target What to show
   */
  const openFromMenu = (target: IIdeaModuleLocation) => {
    navigate(target)
    if (!isOpen || !isNarrowScreen()) return
    isToggled.current = true
    setIsOpen(false)
  }

  /**
   * A menu entry's link: its address, so it opens in a new tab too, and a plain click that opens
   * it in the module.
   *
   * @param target What the entry shows
   */
  const menuLink = (target: IIdeaModuleLocation) => ({
    href: hrefFor(target),
    onClick: (event: MouseEvent<HTMLElement>) => {
      if (!isPlainClick(event)) return
      event.preventDefault()
      openFromMenu(target)
    }
  })

  // The idea open, or the overview; nothing for an idea the list does not have.
  let menuSelection = 'overview'
  if (idea) menuSelection = `idea${idea.item.Id}`
  else if (ideaId) menuSelection = ''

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
          {...(ref === contentButtonRef ? { [CONTENT_MENU_FOCUS_TARGET]: '' } : {})}
          onClick={() => {
            isToggled.current = true
            setIsOpen(!isOpen)
          }}
        />
      </Tooltip>
    )
  }

  const context: IIdeaModuleContext = {
    props,
    state,
    dispatch,
    process,
    list,
    permissions,
    userId,
    itemActions,
    projectDataActions,
    notify,
    pickableProcesses,
    views,
    view,
    idea,
    back,
    overviewOrder,
    setOverviewOrder,
    choices,
    hrefFor,
    navigate,
    chooseProcess,
    setOpenInOverview
  }

  return {
    context,
    page,
    notice,
    hasOverview,
    menuGroups,
    menuSelection,
    menuLink,
    renderHamburger,
    menuButtonRef,
    contentButtonRef,
    containerRef,
    isOpen,
    fluentProviderId,
    toasterId,
    confirmDialog: itemActions.confirmDialog
  } as const
}
