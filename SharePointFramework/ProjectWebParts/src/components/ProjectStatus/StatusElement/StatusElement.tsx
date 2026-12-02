import {
  FluentProvider,
  IdPrefixProvider,
  Popover,
  PopoverSurface,
  PopoverTrigger,
  Tooltip
} from '@fluentui/react-components'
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
  const { commentProps, iconSize, useWrapper, fluentProviderId, iconName, commentId, hasComment } =
    useStatusElement(props)
  const Label = props.asHeading ? 'h3' : 'div'
  return (
    <IdPrefixProvider value={fluentProviderId}>
      <FluentProvider theme={customLightTheme}>
        <ConditionalWrapper
          condition={useWrapper}
          wrapper={(children: ReactNode) =>
            props.iconsOnly ? (
              <Popover openOnHover mouseLeaveDelay={300} positioning='below'>
                <PopoverTrigger disableButtonEnhancement>
                  <button
                    type='button'
                    className={styles.tooltipHost}
                    aria-label={iconName}
                    aria-describedby={hasComment ? commentId : undefined}
                    aria-haspopup='dialog'
                  >
                    {children}
                    {hasComment && <span id={commentId} hidden {...commentProps} />}
                  </button>
                </PopoverTrigger>
                <PopoverSurface aria-label={iconName}>
                  <div className={styles.tooltipContent}>
                    <StatusElement />
                  </div>
                </PopoverSurface>
              </Popover>
            ) : (
              <Tooltip
                withArrow
                relationship='description'
                content={
                  <div className={styles.tooltipContent}>
                    <StatusElement />
                  </div>
                }
              >
                <span className={styles.tooltipHost}>{children}</span>
              </Tooltip>
            )
          }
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
