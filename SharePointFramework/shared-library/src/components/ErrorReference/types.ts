/** The reference code of a diagnostic report, shown with the error it was made for. */
export interface IErrorReferenceProps {
  /**
   * The report's reference code as `trackError` gives it (eight hex characters), or `undefined`
   * when the error is in no report: then nothing is shown
   */
  reference?: string

  /** A class name for the line */
  className?: string
}
