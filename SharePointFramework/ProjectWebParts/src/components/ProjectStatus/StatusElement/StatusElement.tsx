import { FluentProvider, IdPrefixProvider, Tooltip } from '@fluentui/react-components'
import { ConditionalWrapper } from 'pp365-shared-library/lib/components'
import { customLightTheme, tryParseCurrency, tryParsePercentage } from 'pp365-shared-library'
import strings from 'ProjectWebPartsStrings'
import React, { FC, ReactNode, useContext } from 'react'
import { SectionContext } from '../Sections/context'
import styles from './StatusElement.module.scss'
import { StatusElementIcon } from './StatusElementIcon/StatusElementIcon'
import { IStatusElementProps } from './types'
import { useStatusElement } from './useStatusElement'

/** Displays a section's status icon, value, comment and optional total. */
export const StatusElement: FC<IStatusElementProps> = (props) => {
  const { headerProps } = useContext(SectionContext)
  const {
    commentProps,
    iconSize,
    useWrapper,
    setTooltipHost,
    tooltipTarget,
    fluentProviderId,
    iconName,
    commentId,
    hasComment
  } = useStatusElement(props)
  const Label = props.asHeading ? 'h3' : 'div'
  return (
    <IdPrefixProvider value={fluentProviderId}>
      <FluentProvider theme={customLightTheme}>
        <ConditionalWrapper
          condition={useWrapper}
          wrapper={(children: ReactNode) => (
            // An icon shown alone is named by its section and status, and described by the comment
            // alone: as the tooltip's description it was read «Fremdrift: Foran plan Fremdrift
            // Foran plan», the name twice.
            <Tooltip
              withArrow
              relationship={props.iconsOnly ? 'inaccessible' : 'description'}
              positioning={{ target: tooltipTarget }}
              content={
                <div className={styles.tooltipContent}>
                  <StatusElement />
                </div>
              }
            >
              <span
                ref={setTooltipHost}
                className={styles.tooltipHost}
                {...(props.iconsOnly
                  ? {
                      tabIndex: 0,
                      role: 'img',
                      'aria-label': iconName,
                      'aria-describedby': hasComment ? commentId : undefined
                    }
                  : {})}
              >
                {children}
                {props.iconsOnly && hasComment && <span id={commentId} hidden {...commentProps} />}
              </span>
            </Tooltip>
          )}
        >
          {props.iconsOnly ? (
            <StatusElementIcon iconSize={iconSize} />
          ) : (
            <div className={styles.element}>
              <div className={styles.header}>
                <div className={styles.main}>
                  <StatusElementIcon iconSize={iconSize} />
                  <div className={styles.content}>
                    <Label className={styles.label}>{headerProps.label}</Label>
                    <div
                      className={styles.value}
                      title={`${strings.StatusElementText} ${headerProps.label}: ${headerProps.value}`}
                    >
                      {headerProps.value}
                    </div>
                  </div>
                </div>
                {props.summation && props.summation?.result && (
                  <div className={styles.summation}>
                    <div className={styles.label}>{props.summation.description}</div>
                    <div className={styles.value}>
                      {props.summation.renderAs === 'currency'
                        ? tryParseCurrency(props.summation.result?.toString())
                        : props.summation.renderAs === 'percentage'
                          ? (tryParsePercentage(
                              props.summation.result?.toString(),
                              false,
                              0
                            ) as number)
                          : props.summation.result}
                    </div>
                  </div>
                )}
              </div>
              <div {...commentProps} />
            </div>
          )}
        </ConditionalWrapper>
      </FluentProvider>
    </IdPrefixProvider>
  )
}
