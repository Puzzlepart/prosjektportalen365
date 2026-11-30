import strings from 'SharedLibraryStrings'
import React, { FC } from 'react'
import styles from './ErrorReference.module.scss'
import { IErrorReferenceProps } from './types'
import { useErrorReference } from './useErrorReference'

/**
 * The reference code of a diagnostic report (level 4) under the error it was made for,
 * «Referanse: C41F-7A2E», for the user to quote when they ask for help: support finds the report
 * by it. Nothing without a reference. The code selects as a whole, to be copied.
 */
export const ErrorReference: FC<IErrorReferenceProps> = (props) => {
  const { code, className } = useErrorReference(props)
  if (!code) return null
  return (
    <p className={className}>
      {strings.ErrorReferenceLabel}: <span className={styles.code}>{code}</span>
    </p>
  )
}

ErrorReference.displayName = 'ErrorReference'
