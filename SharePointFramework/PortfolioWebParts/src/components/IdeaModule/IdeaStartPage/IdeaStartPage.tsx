import { Button, Switch } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import {
  getFluentIcon,
  NAVIGATION_FOCUS_ATTRIBUTE,
  NAVIGATION_KEY_ATTRIBUTE
} from 'pp365-shared-library'
import React, { FC } from 'react'
import { REGISTER_FOCUS_TARGET, SETTINGS_FOCUS_TARGET } from '../focusTargets'
import styles from './IdeaStartPage.module.scss'
import { useIdeaStartPage } from './useIdeaStartPage'

/**
 * The module's start page (R4, D35): a heading, a sentence and large cards, each a link, with no
 * menu. With several processes and none chosen, a card per process (D7); otherwise a card per
 * view the user has, with its number of ideas, the queues only for processors (D34). Under the
 * cards, the switch to open in the overview from now on (D15), and the way to another process. A
 * site administrator has the process's settings beside the heading (R1, D16).
 */
export const IdeaStartPage: FC = () => {
  const {
    heading,
    intro,
    cards,
    isPicker,
    canChangeProcess,
    openInOverview,
    setOpenInOverview,
    changeProcess,
    settings
  } = useIdeaStartPage()
  return (
    <div className={styles.startPage}>
      <div className={styles.header}>
        <div className={styles.headingRow}>
          {/* Focusable from code, as a process opens from the picker, whose card leaves the page. */}
          <h2 className={styles.heading} tabIndex={-1} {...{ [NAVIGATION_FOCUS_ATTRIBUTE]: '' }}>
            {heading}
          </h2>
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
        <p className={styles.intro}>{intro}</p>
      </div>
      <ul className={styles.cards}>
        {cards.map((card) => {
          const content = (
            <>
              <span className={styles.cardIcon} aria-hidden>
                {getFluentIcon(card.iconName, { size: 40 })}
              </span>
              {/* Blocks, so the parts of its name are read apart: «Mine ideer 1 idé». */}
              <div className={styles.cardText}>
                <div className={styles.cardTitle}>{card.title}</div>
                {card.countText && <div className={styles.cardCount}>{card.countText}</div>}
                {card.description && (
                  <div id={card.descriptionId} className={styles.cardDescription} aria-hidden>
                    {card.description}
                  </div>
                )}
              </div>
            </>
          )
          // Named by its title and count; its description is read after them, not in its name,
          // so a list of the page's links stays short. Its key takes the focus back to it when
          // the view or process it opened goes back to the start page.
          const describedBy = card.description ? card.descriptionId : undefined
          const navigationKey = { [NAVIGATION_KEY_ATTRIBUTE]: card.key }
          return (
            <li key={card.key}>
              {card.href ? (
                <a
                  className={styles.card}
                  href={card.href}
                  onClick={card.onClick}
                  aria-describedby={describedBy}
                  {...navigationKey}
                >
                  {content}
                </a>
              ) : (
                <button
                  type='button'
                  className={styles.card}
                  onClick={card.onClick}
                  aria-describedby={describedBy}
                  {...{ [REGISTER_FOCUS_TARGET]: '' }}
                >
                  {content}
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {!isPicker && (
        <div className={styles.footer}>
          <Switch
            checked={openInOverview}
            onChange={(_event, data) => setOpenInOverview(data.checked)}
            label={strings.Idea.OpenInOverviewLabel}
          />
          {canChangeProcess && (
            <Button
              appearance='subtle'
              icon={getFluentIcon('ArrowSync', { size: 20 })}
              onClick={changeProcess}
            >
              {strings.Idea.ChangeProcessText}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
