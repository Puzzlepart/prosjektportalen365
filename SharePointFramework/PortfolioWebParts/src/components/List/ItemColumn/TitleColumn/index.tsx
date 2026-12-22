import strings from 'PortfolioWebPartsStrings'
import { ProjectInformationPanel } from 'pp365-projectwebparts/lib/components/ProjectInformationPanel'
import { SiteContext } from 'pp365-shared-library'
import React, { FC, ReactNode, useContext } from 'react'
import { ListContext } from '../../context'
import { usePortfolioOverviewContext } from '../../../PortfolioOverview/context'
import styles from './TitleColumn.module.scss'
import { ITitleColumnProps } from './types'
import { Text, Button, Link } from '@fluentui/react-components'
import {
  bundleIcon,
  EyeOffFilled,
  EyeOffRegular,
  PanelRightContractFilled,
  PanelRightContractRegular
} from '@fluentui/react-icons'

const Icons = {
  EyeOff: bundleIcon(EyeOffFilled, EyeOffRegular),
  PanelRight: bundleIcon(PanelRightContractFilled, PanelRightContractRegular)
}

/** Render a project title with a link, information-panel action or unavailable-data indicator. */
export const TitleColumn: FC<ITitleColumnProps> = (props) => {
  const context = useContext(ListContext)
  const portfolioOverviewContext = usePortfolioOverviewContext()
  const url = props.item?.Path || props.item?.SPWebUrl
  const isUserInPortfolioManagerGroup =
    portfolioOverviewContext?.state?.isUserInPortfolioManagerGroup ?? false
  const isParentProject = portfolioOverviewContext?.props?.isParentProject ?? false
  const showChildProjectInfoInProgram =
    portfolioOverviewContext?.state?.showChildProjectInfoInProgram ?? false
  const showPanelButtonWithoutUrl =
    isUserInPortfolioManagerGroup || (isParentProject && showChildProjectInfoInProgram)
  const renderProjectInformationPanel = context?.props?.renderTitleProjectInformationPanel

  /**
   * Renders the title wrapped in a `ProjectInformationPanel` with a toggle button.
   *
   * @param webAbsoluteUrl The project's web. Omitted for a project the user cannot open: the panel
   * then falls back to the current (hub) web context and shows the hub's data for the project. A
   * shielded project's row names its site (`ProjectWebUrl`), since the hub has no data for it.
   */
  const renderPanel = (children: ReactNode, webAbsoluteUrl?: string) => (
    <div className={styles.root}>
      <ProjectInformationPanel
        {...SiteContext.create(context.props.webPartContext, props.item.SiteId, webAbsoluteUrl)}
        title={props.item.Title}
        page='Portfolio'
        hideAllActions={true}
        onRenderToggleElement={(onToggle) => (
          <Button
            className={styles.action}
            appearance='transparent'
            size='small'
            icon={<Icons.PanelRight />}
            title={strings.ProjectInformationPanelButton}
            aria-label={strings.ProjectInformationPanelButton}
            onClick={onToggle}
          />
        )}
      >
        {children}
      </ProjectInformationPanel>
    </div>
  )

  if (!url) {
    if (renderProjectInformationPanel && showPanelButtonWithoutUrl) {
      // A shielded project has no entry in the hub: the panel reads it from its own site.
      return renderPanel(
        <Text size={200} className={styles.title} title={props.item.Title}>
          {props.item.Title}
        </Text>,
        props.item?.ProjectWebUrl
      )
    }
    return (
      <div className={styles.root}>
        <Text size={200} className={styles.title} title={props.item.Title}>
          {props.item.Title}
        </Text>
        <Button
          className={styles.action}
          style={{ cursor: 'default' }}
          appearance='transparent'
          size='small'
          icon={<Icons.EyeOff />}
          title={strings.NoProjectData}
          aria-label={strings.NoProjectData}
        />
      </div>
    )
  }
  if (!renderProjectInformationPanel) {
    return (
      <Link href={url} target='_blank' rel='noopener noreferrer'>
        {props.item.Title}
      </Link>
    )
  }
  return renderPanel(
    <Link
      className={styles.title}
      title={props.item.Title}
      href={url}
      rel='noopener noreferrer'
      target='_blank'
    >
      {props.item.Title}
    </Link>,
    url
  )
}
