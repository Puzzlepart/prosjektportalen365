/* eslint-disable no-console */
import strings from 'ProjectWebPartsStrings'
import styles from './ErrorBoundaryFallback.module.scss'
import React, { FC } from 'react'
import { IErrorBoundaryFallbackProps } from './types'

import { ErrorReference, format } from 'pp365-shared-library'
import { useTelemetryReference } from 'pp365-shared-library/lib/telemetry'
/**
 * Reports a web part rendering failure and logs its original error. At level 4 of usage
 * statistics it shows the reference of the failure's report, for the user to quote.
 */
export const ErrorBoundaryFallback: FC<IErrorBoundaryFallbackProps> = ({ title, error }) => {
  console.error(error)
  const reference = useTelemetryReference(error)
  return (
    <div role='alert' className={styles.root}>
      <h3>{format(strings.ErrorBoundaryFallbackText, title)}</h3>
      <p>{strings.ErrorBoundaryFallbackDescription}</p>
      <pre className={styles.error}>{error.message}</pre>
      <ErrorReference reference={reference} />
    </div>
  )
}
