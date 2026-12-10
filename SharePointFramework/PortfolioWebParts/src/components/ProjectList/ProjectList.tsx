import { Skeleton, SkeletonItem } from '@fluentui/react-components'
import {
  FluentProvider,
  IdPrefixProvider,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
  Overflow,
  OverflowItem,
  SelectTabData,
  Tab,
  TabList,
  useIsOverflowItemVisible,
  useOverflowMenu
} from '@fluentui/react-components'
import { MoreHorizontalRegular } from '@fluentui/react-icons'
import * as strings from 'PortfolioWebPartsStrings'
import { ProjectInformationPanel } from 'pp365-projectwebparts/lib/components/ProjectInformationPanel'
import {
  PhaseAppearancesProvider,
  SiteContext,
  UserMessage,
  customLightTheme,
  format,
  withDefaults
} from 'pp365-shared-library'
import React, { FC } from 'react'
import { isEmpty } from 'underscore'
import styles from './ProjectList.module.scss'
import { IProjectListProps } from './types'
import { useProjectList } from './useProjectList'
import { useProjectListRenderer } from './useProjectListRenderer'
import { ProjectListContext } from './context'
import { Commands } from './Commands'
import resource from 'SharedResources'
import { IProjectListVertical } from './types'

/** Show a vertical in the overflow menu only when its tab no longer fits. */
const OverflowMenuItem: FC<{
  vertical: IProjectListVertical
  onClick: (key: string) => void
}> = ({ vertical, onClick }) => {
  const isVisible = useIsOverflowItemVisible(String(vertical.key))
  if (isVisible) return null
  const Icon = vertical.icon
  return (
    <MenuItem key={vertical.key} icon={<Icon />} onClick={() => onClick(String(vertical.key))}>
      {vertical.text}
    </MenuItem>
  )
}

/** Offer project-selection tabs that overflow the available width. */
const OverflowMenu: FC<{
  verticals: IProjectListVertical[]
  onSelect: (key: string) => void
}> = ({ verticals, onSelect }) => {
  const { ref, isOverflowing, overflowCount } = useOverflowMenu<HTMLButtonElement>()
  if (!isOverflowing) return null
  return (
    <Menu>
      <MenuTrigger disableButtonEnhancement>
        {/* Named by what it shows and what it holds: «+3 flere utvalg» (WCAG 2.4.6, 2.5.3). */}
        <Tab
          ref={ref}
          role='tab'
          value='overflow-menu'
          icon={<MoreHorizontalRegular />}
          aria-label={format(strings.MoreVerticalsLabel, overflowCount)}
        >
          +{overflowCount}
        </Tab>
      </MenuTrigger>
      <MenuPopover>
        <MenuList>
          {verticals.map((v) => (
            <OverflowMenuItem key={v.key} vertical={v} onClick={onSelect} />
          ))}
        </MenuList>
      </MenuPopover>
    </Menu>
  )
}

/** Default selection tabs, card metadata, display mode and quick-launch destinations. */
export const PROJECT_LIST_DEFAULT_PROPS: Partial<IProjectListProps> = {
  sortBy: 'Title',
  showSearchBox: true,
  showRenderModeSelector: true,
  showSortBy: true,
  showClosedProjects: false,
  defaultRenderMode: 'tiles',
  verticalConfigs: [
    {
      title: strings.ProjectsAccessHeaderText,
      iconName: 'LockOpen',
      clientFilter: '{"hasUserAccess":true}',
      fieldFilter: '',
      visibilityRule: '',
      requiresAccess: false,
      isDefault: false,
      searchBoxPlaceholder: strings.ProjectsAccessSearchBoxPlaceholderText
    },
    {
      title: strings.MyProjectsHeaderText,
      iconName: 'PersonCircle',
      clientFilter: '{"isUserMember":true}',
      fieldFilter: '',
      visibilityRule: '',
      requiresAccess: false,
      isDefault: true,
      searchBoxPlaceholder: strings.MyProjectsSearchBoxPlaceholderText
    },
    {
      title: strings.AllProjectsHeaderText,
      iconName: 'Cube',
      clientFilter: '',
      fieldFilter: '',
      visibilityRule: '{"isUserInPortfolioManagerGroup":true}',
      requiresAccess: false,
      isDefault: false,
      searchBoxPlaceholder: strings.AllProjectsSearchBoxPlaceholderText
    },
    {
      title: strings.ParentProjectsHeaderText,
      iconName: 'BoxMultiple',
      clientFilter: '',
      fieldFilter: '{"GtIsParentProject":true}',
      visibilityRule: '',
      requiresAccess: true,
      isDefault: false,
      searchBoxPlaceholder: strings.ParentProjectsSearchBoxPlaceholderText
    },
    {
      title: strings.ProgramsHeaderText,
      iconName: 'BoxMultiple',
      clientFilter: '',
      fieldFilter: '{"GtIsProgram":true}',
      visibilityRule: '',
      requiresAccess: true,
      isDefault: false,
      searchBoxPlaceholder: strings.ProgramSearchBoxPlaceholderText
    }
  ],
  useDynamicColors: true,
  showProjectLogo: true,
  primaryField: 'GtProjectServiceAreaText',
  secondaryField: 'GtProjectTypeText',
  primaryUserField: 'GtProjectOwner',
  secondaryUserField: 'GtProjectManager',
  projectMetadata: [
    'PrimaryField',
    'SecondaryField',
    'PrimaryUserField',
    'SecondaryUserField',
    'ProjectPhase'
  ],
  quickLaunchMenu: [
    {
      order: 10,
      text: resource.Navigation_ProjectStatus_Title,
      relativeUrl: `/${resource.Navigation_ProjectStatus_Url}`
    },
    {
      order: 20,
      text: resource.Navigation_Documents_Title,
      relativeUrl: `/${resource.Navigation_Documents_Url}`
    },
    {
      order: 30,
      text: resource.Navigation_PhaseChecklist_Title,
      relativeUrl: `/${resource.Navigation_PhaseChecklist_Url}`
    },
    {
      order: 40,
      text: resource.Navigation_Tasks_Title,
      relativeUrl: `/${resource.Navigation_Tasks_Url}`
    }
  ]
}

/** Browse configurable project selections as cards or a searchable table. */
export const ProjectList: FC<IProjectListProps> = (incomingProps) => {
  const props = withDefaults(incomingProps, PROJECT_LIST_DEFAULT_PROPS)
  const context = useProjectList(props)
  const renderProjects = useProjectListRenderer(context)

  if (context.state.error) {
    return (
      <IdPrefixProvider value={context.fluentProviderId}>
        <FluentProvider theme={customLightTheme} style={{ background: 'transparent' }}>
          <section className={styles.projectList}>
            <UserMessage
              title={strings.ErrorFetchingProjectsTitle}
              text={context.state.error}
              intent='error'
            />
          </section>
        </FluentProvider>
      </IdPrefixProvider>
    )
  }

  if (context.state.isDataLoaded && context.state.projects.length === 0) {
    return (
      <IdPrefixProvider value={context.fluentProviderId}>
        <FluentProvider theme={customLightTheme} style={{ background: 'transparent' }}>
          <section className={styles.projectList}>
            <UserMessage
              title={strings.NoProjectsFoundTitle}
              text={strings.NoProjectsFoundMessage}
            />
          </section>
        </FluentProvider>
      </IdPrefixProvider>
    )
  }

  return (
    <ProjectListContext.Provider value={context}>
      <IdPrefixProvider value={context.fluentProviderId}>
        <FluentProvider theme={customLightTheme} style={{ background: 'transparent' }}>
          <div className={styles.projectList}>
            <div className={styles.tabs}>
              {context.state.isDataLoaded ? (
                <Overflow>
                  <TabList
                    className={styles.tabList}
                    onTabSelect={(_, data: SelectTabData) => {
                      if (data.value === 'overflow-menu') return
                      context.selectVertical(data.value)
                    }}
                    selectedValue={context.state.selectedVertical?.key}
                  >
                    {context.verticals
                      .filter((vertical) => !vertical.isHidden || !vertical.isHidden(context.state))
                      .map((vertical) => {
                        const Icon = vertical.icon
                        return (
                          <OverflowItem key={vertical.key} id={String(vertical.key)}>
                            <Tab
                              key={vertical.key}
                              id={context.getTabId(vertical.key)}
                              value={vertical.value}
                              icon={<Icon />}
                            >
                              {vertical.text}
                            </Tab>
                          </OverflowItem>
                        )
                      })}
                    <OverflowMenu
                      verticals={context.verticals.filter(
                        (vertical) => !vertical.isHidden || !vertical.isHidden(context.state)
                      )}
                      onSelect={context.selectVertical}
                    />
                  </TabList>
                </Overflow>
              ) : (
                <div className={styles.tabListSkeleton} role='presentation' aria-busy='true'>
                  {Array.from({
                    length: Math.max(context.verticals.length, 3)
                  }).map((_, i) => (
                    <Skeleton key={`tab-skeleton-${i}`} style={{ width: 140 }}>
                      <SkeletonItem style={{ width: 140, height: 36 }} />
                    </Skeleton>
                  ))}
                </div>
              )}
            </div>
            <Commands />
            {context.state.isDataLoaded && isEmpty(context.projects) && (
              <div className={styles.emptyMessage}>
                <UserMessage
                  title={strings.NoProjectsFoundTitle}
                  text={strings.ProjectListEmptyMessage}
                />
              </div>
            )}
            {/* The projects are what the selection's tab shows (WCAG 1.3.1), once there is one. */}
            <div
              className={styles.projects}
              role={context.selectedTabId ? 'tabpanel' : undefined}
              aria-labelledby={context.selectedTabId}
            >
              {/* The list and the cards draw a project's phase as the phase selector draws the
                  step: the phase term sets are read once for them. */}
              <PhaseAppearancesProvider web={props.sp?.web}>
                {renderProjects(context.projects)}
              </PhaseAppearancesProvider>
            </div>
            <ProjectInformationPanel
              {...SiteContext.create(
                props.spfxContext,
                context.state.showProjectInfo?.siteId,
                context.state.showProjectInfo?.url
              )}
              page='Portfolio'
              hidden={!context.state.showProjectInfo}
              hideAllActions={true}
              panelProps={{
                headerText: context.state.showProjectInfo?.title,
                onClose: () => {
                  context.setState({ showProjectInfo: null })
                }
              }}
            />
          </div>
        </FluentProvider>
      </IdPrefixProvider>
    </ProjectListContext.Provider>
  )
}
