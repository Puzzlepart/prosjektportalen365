/**
 * Props for the ShieldedProjectUnresolvedMessage component.
 */
export interface IShieldedProjectUnresolvedMessageProps {
  /**
   * The caller still shows its data and only stops changes to it, as the project information and
   * the phase selector do: the message says that nothing can be changed, not that the data is
   * not available.
   */
  readOnly?: boolean

  /**
   * Class name for the message's root, for the caller's placement.
   */
  className?: string
}
