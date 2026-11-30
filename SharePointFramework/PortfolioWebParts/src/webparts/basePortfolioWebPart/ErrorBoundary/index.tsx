import strings from 'PortfolioWebPartsStrings'
import styles from './ErrorBoundaryFallback.module.scss'
import React, { FC } from 'react'
import { IErrorBoundaryFallbackProps } from './types'
import { ErrorReference, format } from 'pp365-shared-library'
import { useTelemetryReference } from 'pp365-shared-library/lib/telemetry'

/**
 * Announce a web-part render failure with its title and error details. At level 4 of usage
 * statistics it shows the reference of the failure's report, for the user to quote.
 */
export const ErrorBoundaryFallback: FC<IErrorBoundaryFallbackProps> = (props) => {
  const reference = useTelemetryReference(props.error)
  return (
    <div role='alert' className={styles.root}>
      <h3>{format(strings.ErrorBoundaryFallbackText, props.title)}</h3>
      <p>{strings.ErrorBoundaryFallbackDescription}</p>
      <pre className={styles.error}>{props.error.message}</pre>
      <ErrorReference reference={reference} />
    </div>
  )
}
