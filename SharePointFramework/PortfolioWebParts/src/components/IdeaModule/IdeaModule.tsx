import React, { FC } from 'react'
import styles from './IdeaModule.module.scss'
import { IdeaModuleContext } from './context'
import { IdeaPhase, IIdeaModuleProps } from './types'
import { useIdeaModule } from './useIdeaModule'
import * as strings from 'PortfolioWebPartsStrings'
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  Divider,
  FluentProvider,
  IdPrefixProvider,
  Spinner,
  NavCategory,
  NavCategoryItem,
  NavDrawer,
  NavDrawerBody,
  NavDrawerHeader,
  NavSectionHeader,
  NavSubItem,
  NavSubItemGroup,
  NavDivider,
  AppItemStatic,
  NavItem
} from '@fluentui/react-components'
import {
  customLightTheme,
  getFluentIcon,
  ListItemView,
  UserMessage,
  withDefaults
} from 'pp365-shared-library'
import {
  Board20Filled,
  Board20Regular,
  NotePin20Filled,
  NotePin20Regular,
  Lightbulb20Filled,
  Lightbulb20Regular,
  bundleIcon
} from '@fluentui/react-icons'
import { IdeaPhaseBar } from './IdeaPhaseBar'
import { PortfolioAggregation } from 'components'
import resource from 'SharedResources'

const Dashboard = bundleIcon(Board20Filled, Board20Regular)
const Lightbulb = bundleIcon(Lightbulb20Filled, Lightbulb20Regular)
const JobPostings = bundleIcon(NotePin20Filled, NotePin20Regular)

const IDEA_MODULE_DEFAULT_PROPS: Partial<IIdeaModuleProps> = {
  dataSource: strings.Idea.RegisteredIdeasTitle,
  dataSourceCategory: strings.Idea.ModuleTitle,
  showCommandBar: true,
  showExcelExportButton: true,
  showFilters: true,
  showViewSelector: true,
  lockedColumns: false,
  ideaConfigurationList: resource.Lists_Idea_Configuration_Title,
  ideaConfiguration: 'Standard',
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
 * Browse the ideas of a process and show a selected idea's registration, processing and phase.
 * A process whose ideas are still in the old lists, or whose list cannot be read, shows why
 * instead.
 */
export const IdeaModule: FC<IIdeaModuleProps> = (incomingProps) => {
  const props = withDefaults(incomingProps, IDEA_MODULE_DEFAULT_PROPS)
  const {
    state,
    dispatch,
    notice,
    ideaGroups,
    columns,
    openOverview,
    openIdea,
    renderHamburger,
    menuButtonRef,
    contentButtonRef,
    renderStatus,
    handleToggle,
    isOpen,
    openItems,
    fluentProviderId
  } = useIdeaModule(props)
  const isInProcessing = !!state.selectedIdea && state.selectedIdea.phase !== IdeaPhase.Registration

  return (
    <IdeaModuleContext.Provider value={{ props, state, dispatch }}>
      <IdPrefixProvider value={fluentProviderId}>
        <FluentProvider theme={customLightTheme}>
          {state.loading ? (
            <Spinner
              className={styles.loading}
              label={strings.Idea.ModuleLoadingText}
              size='extra-large'
            />
          ) : notice ? (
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
            </div>
          ) : (
            <div className={styles.ideaModule}>
              <NavDrawer
                selectedValue={
                  state.selectedView ? 'overview' : `nav${state.selectedIdea?.item.Id.toString()}`
                }
                defaultSelectedCategoryValue={
                  isInProcessing ? 'processingIdeas' : 'registrationIdeas'
                }
                defaultOpenCategories={isInProcessing ? ['processingIdeas'] : ['registrationIdeas']}
                open={isOpen}
                type='inline'
                size='small'
                className={styles.nav}
              >
                <NavDrawerHeader>{renderHamburger(menuButtonRef)}</NavDrawerHeader>
                <NavDrawerBody className={styles.navBody}>
                  <AppItemStatic icon={getFluentIcon('Lightbulb')}>
                    {strings.Idea.ModuleTitle}
                  </AppItemStatic>
                  <NavItem
                    icon={<Dashboard />}
                    key='overview'
                    value='overview'
                    onClick={openOverview}
                  >
                    {strings.Idea.OverviewTitle}
                  </NavItem>
                  <NavSectionHeader>{strings.Idea.RegistrationSectionTitle}</NavSectionHeader>
                  <NavCategory value='registrationIdeas'>
                    <NavCategoryItem icon={<Lightbulb />} value='registration'>
                      {strings.Idea.RegisteredIdeasTitle}
                    </NavCategoryItem>
                    <NavSubItemGroup>
                      {ideaGroups.registered.length > 0 ? (
                        ideaGroups.registered.map((idea) => (
                          <NavSubItem
                            key={idea.Id.toString()}
                            value={`nav${idea.Id.toString()}`}
                            onClick={() => openIdea(idea)}
                          >
                            {idea?.Title}
                          </NavSubItem>
                        ))
                      ) : (
                        <div className={styles.noIdeas}>{strings.Idea.NoRegisteredIdeasText}</div>
                      )}
                    </NavSubItemGroup>
                  </NavCategory>
                  <NavDivider />
                  <NavSectionHeader>{strings.Idea.ProcessingSectionTitle}</NavSectionHeader>
                  <NavCategory value='processingIdeas'>
                    <NavCategoryItem icon={<JobPostings />} value='processing'>
                      {strings.Idea.ProcessingIdeasTitle}
                    </NavCategoryItem>
                    <NavSubItemGroup>
                      {ideaGroups.inProcessing.length > 0 ? (
                        ideaGroups.inProcessing.map((idea) => (
                          <NavSubItem
                            key={idea.Id.toString()}
                            value={`nav${idea.Id.toString()}`}
                            onClick={() => openIdea(idea)}
                          >
                            {idea?.Title}
                          </NavSubItem>
                        ))
                      ) : (
                        <div className={styles.noIdeas}>{strings.Idea.NoProcessingIdeasText}</div>
                      )}
                    </NavSubItemGroup>
                  </NavCategory>
                </NavDrawerBody>
              </NavDrawer>

              {state.error && (
                <div className={styles.error}>
                  <UserMessage
                    title={state.error.title}
                    text={state.error.message}
                    intent='error'
                  />
                </div>
              )}
              {state.selectedView && (
                <div className={styles.overview}>
                  <div className={styles.hamburger}>
                    {!isOpen && renderHamburger(contentButtonRef)}
                  </div>
                  <div className={styles.ideaList}>
                    <PortfolioAggregation
                      {...props}
                      key={state.selectedView?.id}
                      title={state.selectedView?.title}
                    />
                  </div>
                </div>
              )}
              {state.selectedIdea && (
                <div className={styles.content}>
                  <>
                    <div className={styles.ideaHeader}>
                      <div className={styles.phasebar}>
                        <div className={styles.hamburger}>
                          {!isOpen && renderHamburger(contentButtonRef)}
                        </div>
                        <IdeaPhaseBar />
                      </div>
                      {/* Below the page's title, as a web part's heading is (WCAG 1.3.1). */}
                      <h2 className={styles.ideaTitle}>{state.selectedIdea.item.Title}</h2>
                    </div>
                    {isInProcessing ? (
                      <>
                        <Accordion
                          openItems={openItems}
                          onToggle={handleToggle}
                          multiple
                          collapsible
                        >
                          <AccordionItem value='registration'>
                            <AccordionHeader
                              className={styles.accordion}
                              size='large'
                              icon={getFluentIcon('Lightbulb')}
                            >
                              {strings.Idea.RegisteredIdeaTitle}
                            </AccordionHeader>
                            <AccordionPanel style={{ margin: 0 }}>
                              <div className={styles.fields}>
                                <ListItemView
                                  item={state.selectedIdea.item}
                                  columns={[...columns.registration, ...columns.recommendation]}
                                  showTitle={false}
                                />
                              </div>
                            </AccordionPanel>
                          </AccordionItem>
                        </Accordion>
                        <Divider />
                        <div className={styles.fields}>
                          <ListItemView
                            item={state.selectedIdea.item}
                            columns={columns.processing}
                            showTitle={false}
                          />
                        </div>
                      </>
                    ) : (
                      <div className={styles.fields}>
                        <ListItemView
                          item={state.selectedIdea.item}
                          columns={columns.registration}
                          showTitle={false}
                        />
                      </div>
                    )}
                    {renderStatus()}
                  </>
                </div>
              )}
            </div>
          )}
        </FluentProvider>
      </IdPrefixProvider>
    </IdeaModuleContext.Provider>
  )
}

IdeaModule.displayName = 'IdeaModule'
