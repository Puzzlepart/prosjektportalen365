import {
  Button,
  FluentProvider,
  IdPrefixProvider,
  Link,
  Popover,
  PopoverSurface,
  PopoverTrigger
} from '@fluentui/react-components'
import strings from 'PortfolioExtensionsStrings'
import { customLightTheme, getFluentIcon } from 'pp365-shared-library'
import React, { FC } from 'react'
import styles from './DiagnosticsMark.module.scss'
import { useDiagnosticsMark } from './useDiagnosticsMark'

/**
 * «Diagnostikk er på»: tells site administrators that the hub sends error reports (level 4 of
 * usage statistics), what they hold, and where the level is changed. The switch has no end date:
 * the mark is the reminder. Other users see nothing.
 */
export const DiagnosticsMark: FC = () => {
  const { isShown, settingsUrl, fluentProviderId } = useDiagnosticsMark()
  if (!isShown) return null
  return (
    <IdPrefixProvider value={fluentProviderId}>
      <FluentProvider theme={customLightTheme}>
        {/* It holds a link: the trap keeps Tab in it until Escape (WCAG 2.4.3). */}
        <Popover withArrow trapFocus positioning='above-end'>
          <PopoverTrigger disableButtonEnhancement>
            <Button size='small' appearance='subtle' icon={getFluentIcon('ErrorCircle')}>
              {strings.DiagnosticsMarkLabel}
            </Button>
          </PopoverTrigger>
          <PopoverSurface aria-label={strings.DiagnosticsMarkLabel} className={styles.surface}>
            <p>{strings.DiagnosticsMarkDescription}</p>
            <Link href={settingsUrl} target='_blank'>
              {strings.DiagnosticsMarkSettingsLinkText}
            </Link>
          </PopoverSurface>
        </Popover>
      </FluentProvider>
    </IdPrefixProvider>
  )
}
