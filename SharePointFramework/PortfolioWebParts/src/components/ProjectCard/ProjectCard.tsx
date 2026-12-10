import React, { FC } from 'react'
import { ProjectCardContext } from '../ProjectList/ProjectCard/context'
import { IProjectCardProps } from './types'
import { useProjectCard } from './useProjectCard'
import { FluentProvider, IdPrefixProvider } from '@fluentui/react-components'
import { ProjectCard as ProjectNewsCard } from '../ProjectList/ProjectCard'
import {
  customLightTheme,
  LoadingSkeleton,
  PhaseAppearancesProvider,
  SiteContext,
  UserMessage,
  withDefaults
} from 'pp365-shared-library'
import strings from 'PortfolioWebPartsStrings'
import { ProjectInformationPanel } from 'pp365-projectwebparts/lib/components/ProjectInformationPanel'
import resource from 'SharedResources'

/** Default card metadata, personas, colors and quick-launch destinations. */
export const PROJECT_CARD_DEFAULT_PROPS: Partial<IProjectCardProps> = {
  useDynamicColors: true,
  showProjectLogo: true,
  primaryField: 'GtProjectServiceAreaText',
  secondaryField: 'GtProjectTypeText',
  primaryUserField: 'GtProjectOwner',
  secondaryUserField: 'GtProjectManager',
  projectMetadata: [
    'PrimaryUserField',
    'SecondaryUserField',
    'PrimaryField',
    'SecondaryField',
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

/** Load and display one project card with its project-information panel. */
export const ProjectCard: FC<IProjectCardProps> = (incomingProps) => {
  const props = withDefaults(incomingProps, PROJECT_CARD_DEFAULT_PROPS)
  const { state, setState, createCardContext, fluentProviderId } = useProjectCard(props)

  return (
    <IdPrefixProvider value={fluentProviderId}>
      <FluentProvider theme={customLightTheme}>
        {/* It showed nothing while loading, and nothing when the fetch failed. */}
        {state.loading && <LoadingSkeleton />}
        {state.error && <UserMessage intent='error' text={strings.ProjectCard.LoadErrorText} />}
        {state.isDataLoaded && (
          <ProjectCardContext.Provider value={createCardContext(state.project)}>
            {/* The card draws the project's phase as the phase selector draws the step. */}
            <PhaseAppearancesProvider web={props.sp?.web}>
              <ProjectNewsCard />
            </PhaseAppearancesProvider>
          </ProjectCardContext.Provider>
        )}
        <ProjectInformationPanel
          {...SiteContext.create(
            props.spfxContext,
            state.showProjectInfo?.siteId,
            state.showProjectInfo?.url
          )}
          page='Portfolio'
          hidden={!state.showProjectInfo}
          hideAllActions={true}
          panelProps={{
            headerText: state.showProjectInfo?.title,
            onClose: () => {
              setState({ showProjectInfo: null })
            }
          }}
        />
      </FluentProvider>
    </IdPrefixProvider>
  )
}
