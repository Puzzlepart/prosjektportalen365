import styles from './ErrorReference.module.scss'
import { IErrorReferenceProps } from './types'

/**
 * The reference code as the user reads it out, in capitals and in two groups of four
 * (`C41F-7A2E`), and the line's class names. No code when there is no reference.
 *
 * @param props The reference and the class name
 */
export function useErrorReference(props: IErrorReferenceProps): {
  code?: string
  className: string
} {
  const reference = typeof props.reference === 'string' ? props.reference.trim() : ''
  const code = reference
    ? reference.toUpperCase().replace(/^([0-9A-F]{4})([0-9A-F]{4})$/, '$1-$2')
    : undefined
  return { code, className: [styles.root, props.className].filter(Boolean).join(' ') }
}
