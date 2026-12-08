import React, { FC } from 'react'
import { FluentProvider, IdPrefixProvider, InfoLabel, useId } from '@fluentui/react-components'
import { IWebPartTitleProps } from './types'
import styles from './WebPartTitle.module.scss'
import strings from 'SharedLibraryStrings'
import { customLightTheme, format } from '../../util'

/**
 * Displays a web part or section heading with an optional HTML information description.
 */
export const WebPartTitle: FC<IWebPartTitleProps> = (props) => {
  const fluentProviderId = useId('fp-webpart-title')
  // The info button's name: Fluent names it "information" when its label is empty, as it is here.
  const infoName = format(strings.Aria.InfoLabelTitle, props?.title)
  // A section inside a web part takes the level below the web part's own title.
  const Heading = props?.headingLevel === 3 ? 'h3' : 'h2'

  return (
    <IdPrefixProvider value={fluentProviderId}>
      <FluentProvider id={fluentProviderId} className={styles.root} theme={customLightTheme}>
        {/* No `title`: the heading wraps, it is never cut short, and NVDA read the name twice
            («Prosjektinformasjon overskrift Prosjektinformasjon»). */}
        <Heading className={styles.heading} hidden={!props?.title}>
          <span className={styles.title}>{props?.title}</span>
        </Heading>
        {props?.description && (
          <div className={styles.infoLabel} title={infoName}>
            <InfoLabel
              size='large'
              infoButton={{ 'aria-label': infoName }}
              info={
                <div
                  className={styles.infoLabelContent}
                  dangerouslySetInnerHTML={{
                    __html: props?.description
                  }}
                />
              }
            />
          </div>
        )}
        {props?.indicator && <div className={styles.indicator}>{props.indicator}</div>}
      </FluentProvider>
    </IdPrefixProvider>
  )
}
