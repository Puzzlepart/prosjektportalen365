import { Button, Tooltip } from '@fluentui/react-components'
import { FluentIconName, getFluentIcon } from 'pp365-shared-library'
import React, { FC } from 'react'
import styles from './IdeaPager.module.scss'
import { IIdeaPagerLink } from './types'
import { useIdeaPager } from './useIdeaPager'

/** The button to the idea before or after: a link, so it can open in a new tab too. */
const PagerButton: FC<{ link: IIdeaPagerLink; iconName: FluentIconName }> = ({
  link,
  iconName
}) => (
  <Tooltip content={link.label} relationship='label' withArrow>
    <Button
      as='a'
      appearance='subtle'
      icon={getFluentIcon(iconName, { size: 20 })}
      href={link.href}
      onClick={link.onClick}
      disabledFocusable={link.isDisabled}
    />
  </Tooltip>
)

/**
 * The idea page's way to the idea before and the one after, with the idea's place between them,
 * «2 av 4», in the order of the overview the idea was opened from (D109).
 */
export const IdeaPager: FC = () => {
  const pager = useIdeaPager()
  if (!pager) return null
  return (
    <div className={styles.ideaPager} role='group' aria-label={pager.label}>
      <PagerButton link={pager.previous} iconName='ChevronLeft' />
      <span className={styles.position}>{pager.positionText}</span>
      <PagerButton link={pager.next} iconName='ChevronRight' />
    </div>
  )
}
