import { Button, Tooltip } from '@fluentui/react-components'
import { ArrowRightFilled, ArrowRightRegular, bundleIcon } from '@fluentui/react-icons'
import strings from 'PortfolioWebPartsStrings'
import { format } from 'pp365-shared-library'
import React, { FC } from 'react'
import { ICompleteSetupButtonProps } from './types'
import { useCompleteSetupButton } from './useCompleteSetupButton'

const ArrowRight = bundleIcon(ArrowRightFilled, ArrowRightRegular)

/**
 * The list view's «Fullfør oppsett» for a site that awaits the setup, where a project has its quick
 * menu: a link to the site, where the setup starts for its owner, as the awaiting-setup card's
 * button is, with its arrow. The column has room for an icon only, as the quick menu's button
 * beside it, so the text is the tooltip and the name, with the project in it: every such row has
 * the button (WCAG 2.4.4).
 */
export const CompleteSetupButton: FC<ICompleteSetupButtonProps> = ({ project, size }) => {
  const { setButton, tooltipTarget } = useCompleteSetupButton()
  return (
    <Tooltip
      content={format(strings.CompleteSetupAriaLabel, project.title)}
      relationship='label'
      withArrow
      positioning={{ target: tooltipTarget }}
    >
      <Button
        as='a'
        ref={setButton}
        href={project.url}
        target='_blank'
        rel='noopener noreferrer'
        icon={<ArrowRight />}
        size={size}
      />
    </Tooltip>
  )
}
