import { Button, Divider, Switch } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import {
  getFluentIcon,
  NAVIGATION_FOCUS_ATTRIBUTE,
  NAVIGATION_KEY_ATTRIBUTE
} from 'pp365-shared-library'
import React, { FC } from 'react'
import { REGISTER_FOCUS_TARGET, SETTINGS_FOCUS_TARGET } from '../focusTargets'
import { IdeaProcessPicker } from '../IdeaProcessPicker'
import { IdeaQueueList } from './IdeaQueueList'
import styles from './IdeaStartPage.module.scss'
import { LatestIdeas } from './LatestIdeas'
import { useIdeaStartPage } from './useIdeaStartPage'

/**
 * The module's start page (R4, D91): a heading and a sentence, «Registrer ny idé» as its one
 * primary action, and «Mine ideer» and «Alle ideer» as two cards with their number of ideas; then,
 * side by side where there is room, the processors' queues (D34) and the user's latest ideas. Last
 * the switch to open in the overview from now on (D15). Beside the heading, the process where
 * there are several (D93), and its settings for a site administrator (D16). No menu.
 */
export const IdeaStartPage: FC = () => {
  const {
    heading,
    intro,
    register,
    cards,
    queues,
    latestIdeas,
    settings,
    openInOverview,
    setOpenInOverview
  } = useIdeaStartPage()
  return (
    <div className={styles.startPage}>
      <div className={styles.header}>
        <div className={styles.headingRow}>
          {/* Focusable from code, for a start page that comes in place of what had the focus. */}
          <h2 className={styles.heading} tabIndex={-1} {...{ [NAVIGATION_FOCUS_ATTRIBUTE]: '' }}>
            {heading}
          </h2>
          <div className={styles.headerActions}>
            <IdeaProcessPicker />
            {settings && (
              <Button
                as='a'
                appearance='subtle'
                icon={getFluentIcon('Settings', { size: 20 })}
                href={settings.href}
                onClick={settings.onClick}
                {...{ [SETTINGS_FOCUS_TARGET]: 'link' }}
              >
                {strings.Idea.SettingsText}
              </Button>
            )}
          </div>
        </div>
        <p className={styles.intro}>{intro}</p>
      </div>
      {register && (
        <Button
          className={styles.register}
          appearance='primary'
          size='large'
          icon={getFluentIcon('LightbulbSparkle', { size: 24 })}
          onClick={register}
          {...{ [REGISTER_FOCUS_TARGET]: '' }}
        >
          {strings.Idea.RegisterIdeaText}
        </Button>
      )}
      {/* An explicit role: Safari drops a list's role when its markers are hidden. */}
      <ul className={styles.cards} role='list'>
        {cards.map((card) => (
          <li key={card.key}>
            {/* Named by its title and count, and its description read after them, so a list of the
                page's links stays short. Its key takes the focus back when its view closes. */}
            <a
              className={styles.card}
              href={card.href}
              onClick={card.onClick}
              aria-label={card.label}
              aria-describedby={card.descriptionId}
              {...{ [NAVIGATION_KEY_ATTRIBUTE]: card.key }}
            >
              <span className={styles.cardHeader}>
                <span className={styles.cardIcon}>
                  {getFluentIcon(card.iconName, { size: 24 })}
                </span>
                <span className={styles.cardTitle}>{card.title}</span>
                <span className={styles.cardArrow}>
                  {getFluentIcon('ChevronRight', { size: 20 })}
                </span>
              </span>
              <span className={styles.cardCount}>{card.count}</span>
              <span id={card.descriptionId} className={styles.cardDescription}>
                {card.description}
              </span>
            </a>
          </li>
        ))}
      </ul>
      {(queues.length > 0 || latestIdeas.length > 0) && (
        <>
          <Divider />
          <div className={styles.sections}>
            {queues.length > 0 && <IdeaQueueList queues={queues} />}
            {latestIdeas.length > 0 && <LatestIdeas ideas={latestIdeas} />}
          </div>
        </>
      )}
      <Switch
        className={styles.openInOverview}
        checked={openInOverview}
        onChange={(_event, data) => setOpenInOverview(data.checked)}
        label={strings.Idea.OpenInOverviewLabel}
      />
    </div>
  )
}
