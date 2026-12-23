/** A value from a fixed set, such as a recommendation, shown as a tag. */
export interface IStatusTagProps {
  /**
   * The value. Nothing is shown without one.
   */
  label?: string

  /**
   * Class name of the tag, for its colours (`PhaseTag`).
   */
  className?: string
}
