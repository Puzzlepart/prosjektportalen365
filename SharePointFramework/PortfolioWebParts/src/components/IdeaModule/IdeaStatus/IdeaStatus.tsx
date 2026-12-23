import { mergeClasses } from '@fluentui/react-components'
import { getFluentIcon } from 'pp365-shared-library'
import React, { FC } from 'react'
import styles from './IdeaStatus.module.scss'
import { IdeaStatusKind, useIdeaStatus } from './useIdeaStatus'

/** The class with the colours of an approval, a consideration and a rejection. */
const KIND_CLASSES: Partial<Record<IdeaStatusKind, string>> = {
  approve: styles.approve,
  consideration: styles.consideration,
  reject: styles.reject
}

/**
 * Where the idea stands, at the top of its page (D108): «Beslutning: Godkjent» with the comment
 * that came with it, or what it waits for, in the colour and with the icon of an approval, a
 * consideration or a rejection.
 */
export const IdeaStatus: FC = () => {
  const { kind, iconName, title, comment } = useIdeaStatus()
  return (
    <div className={mergeClasses(styles.ideaStatus, KIND_CLASSES[kind])}>
      <span className={styles.icon}>
        {getFluentIcon(iconName, { size: 20, bundle: false, filled: true })}
      </span>
      <div className={styles.text}>
        <h3 className={styles.title}>{title}</h3>
        {comment && <p className={styles.comment}>{comment}</p>}
      </div>
    </div>
  )
}
