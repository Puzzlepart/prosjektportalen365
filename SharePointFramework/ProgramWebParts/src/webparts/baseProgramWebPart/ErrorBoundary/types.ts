import { ReactNode } from 'react'

export interface IErrorBoundaryProps {
  /**
   * Called once when what the boundary holds fails to render, with the error and React's
   * component stack. The base web part counts the failure by a code; at level 4 of usage
   * statistics the error goes into a report, whose reference code it gives back
   */
  onError: (error: Error, componentStack?: string) => string | undefined

  /**
   * What the web part renders
   */
  children?: ReactNode
}

export interface IErrorBoundaryState {
  /**
   * The error that was thrown while rendering, once one was
   */
  error?: Error

  /**
   * The reference code of the error's report, when it is in one
   */
  reference?: string
}
