import {
  Button,
  FluentProvider,
  IdPrefixProvider,
  NavCategory,
  NavCategoryItem,
  NavDivider,
  NavDrawer,
  NavDrawerBody,
  NavDrawerHeader,
  NavItem,
  NavSubItem,
  NavSubItemGroup,
  Spinner,
  Toaster
} from '@fluentui/react-components'
import {
  ArrowLeft20Filled,
  ArrowLeft20Regular,
  Board20Filled,
  Board20Regular,
  bundleIcon
} from '@fluentui/react-icons'
import * as strings from 'PortfolioWebPartsStrings'
import { customLightTheme, getFluentIcon, UserMessage, withDefaults } from 'pp365-shared-library'
import resource from 'SharedResources'
import React, { FC } from 'react'
import { IdeaModuleContext } from './context'
import { SETTINGS_FOCUS_TARGET } from './focusTargets'
import { IdeaForm } from './IdeaForm'
import { IdeaScoringPanel } from './IdeaScoringPanel'
import { IdeaSettings } from './IdeaSettings'
import styles from './IdeaModule.module.scss'
import { IdeaOverview } from './IdeaOverview'
import { IdeaPage } from './IdeaPage'
import { IdeaStartPage } from './IdeaStartPage'
import { IIdeaModuleProps } from './types'
import { useIdeaModule } from './useIdeaModule'

const Back = bundleIcon(ArrowLeft20Filled, ArrowLeft20Regular)
const Overview = bundleIcon(Board20Filled, Board20Regular)

/** The module's defaults: Idékonfigurasjon, the overview's commands and the hidden fields. */
export const IDEA_MODULE_DEFAULT_PROPS: Partial<IIdeaModuleProps> = {
  ideaConfigurationList: resource.Lists_Idea_Configuration_Title,
  showFilters: true,
  showExcelExportButton: true,
  hiddenRegFields: ['Title'],
  hiddenProcFields: [
    'Title',
    'GtIdeaProjectData',
    'GtIdeaStrategicValue',
    'GtIdeaStrategicNumber',
    'GtIdeaQualityBenefit',
    'GtIdeaQualityNumber',
    'GtIdeaEconomicBenefit',
    'GtIdeaEconomicNumber',
    'GtIdeaOperationalNeed',
    'GtIdeaOperationalNumber',
    'GtIdeaRisk',
    'GtIdeaRiskNumber',
    'GtIdeaManualScore',
    'GtIdeaManualComment',
    'GtIdeaScore',
    'GtIdeaPriority'
  ]
}

/**
 * The idea module: a start page with a card per view of the ideas (D35), or per process when
 * there are several (D7); once a card is opened, a menu with the card's ideas by phase beside its
 * overview or an idea's page. Ideas are registered and edited in the shared form (`IdeaForm`),
 * and scored in the drawer «Vurder idé» (`IdeaScoringPanel`). A site administrator has each
 * process's settings (`IdeaSettings`, D16).
 * A process whose ideas are still in the old lists, or whose list cannot be read, shows why
 * instead.
 */
export const IdeaModule: FC<IIdeaModuleProps> = (incomingProps) => {
  const props = withDefaults(incomingProps, IDEA_MODULE_DEFAULT_PROPS)
  const {
    context,
    page,
    notice,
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
    confirmDialog
  } = useIdeaModule(props)
  const { process, view, state } = context

  return (
    <IdeaModuleContext.Provider value={context}>
      <IdPrefixProvider value={fluentProviderId}>
        <FluentProvider theme={customLightTheme} ref={containerRef}>
          {page === 'loading' && (
            <Spinner
              className={styles.loading}
              label={strings.Idea.ModuleLoadingText}
              size='extra-large'
            />
          )}
          {page === 'notice' && (
            <div className={styles.notice}>
              {/* The texts name lists and processes as their rows have them: plain text here,
                  never through the message's markdown. */}
              <UserMessage title={notice.title} intent={notice.intent}>
                <p className={styles.noticeText}>{notice.text}</p>
                {notice.legacyLists?.length > 0 && (
                  <ul className={styles.legacyLists} aria-label={strings.Idea.NotMovedListsLabel}>
                    {notice.legacyLists.map((legacyList) => (
                      <li key={legacyList.url}>
                        <a href={legacyList.url}>{legacyList.title}</a>
                      </li>
                    ))}
                  </ul>
                )}
                {notice.adminText && <p className={styles.noticeText}>{notice.adminText}</p>}
              </UserMessage>
              {notice.settingsProcessId && (
                <Button
                  className={styles.changeProcess}
                  appearance='subtle'
                  icon={getFluentIcon('Settings', { size: 20 })}
                  onClick={() =>
                    context.navigate({ processId: notice.settingsProcessId, view: 'settings' })
                  }
                  {...{ [SETTINGS_FOCUS_TARGET]: 'link' }}
                >
                  {strings.Idea.SettingsText}
                </Button>
              )}
              {process && context.pickableProcesses.length > 1 && (
                <Button
                  className={styles.changeProcess}
                  appearance='subtle'
                  icon={getFluentIcon('ArrowSync', { size: 20 })}
                  onClick={context.changeProcess}
                >
                  {strings.Idea.ChangeProcessText}
                </Button>
              )}
            </div>
          )}
          {(page === 'processes' || page === 'start') && <IdeaStartPage />}
          {/* Drawn anew for each process, so its settings start from what it has. */}
          {page === 'settings' && <IdeaSettings key={process.id} />}
          {page === 'view' && (
            <div className={styles.ideaModule}>
              <NavDrawer
                // Each view opens with all its phases open.
                key={`${process.id}-${view.view.key}`}
                selectedValue={menuSelection}
                defaultOpenCategories={menuGroups.map((group) => `phase${group.phase}`)}
                open={isOpen}
                type='inline'
                size='small'
                className={styles.nav}
              >
                <NavDrawerHeader>{renderHamburger(menuButtonRef)}</NavDrawerHeader>
                <NavDrawerBody className={styles.navBody}>
                  <NavItem icon={<Back />} value='start' {...menuLink({ processId: process.id })}>
                    {strings.Idea.StartNavText}
                  </NavItem>
                  <NavDivider />
                  <NavItem
                    icon={<Overview />}
                    value='overview'
                    {...menuLink({ processId: process.id, view: view.view.key })}
                  >
                    {view.view.title}
                  </NavItem>
                  {menuGroups.map((group) => (
                    <NavCategory key={group.phase} value={`phase${group.phase}`}>
                      <NavCategoryItem>{group.name}</NavCategoryItem>
                      <NavSubItemGroup>
                        {group.ideas.map((item) => (
                          <NavSubItem
                            key={item.Id}
                            value={`idea${item.Id}`}
                            {...menuLink({
                              processId: process.id,
                              view: view.view.key,
                              ideaId: item.Id
                            })}
                          >
                            {item.Title}
                          </NavSubItem>
                        ))}
                      </NavSubItemGroup>
                    </NavCategory>
                  ))}
                  {menuGroups.length === 0 && (
                    <div className={styles.noIdeas}>{strings.Idea.NoIdeasInViewText}</div>
                  )}
                </NavDrawerBody>
              </NavDrawer>
              <div className={styles.content}>
                {!isOpen && (
                  <div className={styles.hamburger}>{renderHamburger(contentButtonRef)}</div>
                )}
                {/* Each view starts without a search, filters or grouping of another view's. */}
                {state.location.ideaId ? <IdeaPage /> : <IdeaOverview key={view.view.key} />}
              </div>
            </div>
          )}
          {page !== 'loading' && page !== 'notice' && (
            <>
              <IdeaForm />
              <IdeaScoringPanel />
            </>
          )}
          {confirmDialog}
          <Toaster toasterId={toasterId} />
        </FluentProvider>
      </IdPrefixProvider>
    </IdeaModuleContext.Provider>
  )
}

IdeaModule.displayName = 'IdeaModule'
