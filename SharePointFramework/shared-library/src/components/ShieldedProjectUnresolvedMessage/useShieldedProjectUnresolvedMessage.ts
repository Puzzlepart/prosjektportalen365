import strings from 'SharedLibraryStrings'
import { IShieldedProjectUnresolvedMessageProps } from './types'

/**
 * The title and text of the message: for a caller without its data, those of the error
 * `PortalDataService` throws for the project's data while it is unresolved whether the project is
 * shielded; for a caller that still shows its data, that nothing can be changed.
 */
export function useShieldedProjectUnresolvedMessage(props: IShieldedProjectUnresolvedMessageProps) {
  return props.readOnly
    ? {
        title: strings.ShieldedProjectUnresolvedReadOnlyTitle,
        text: strings.ShieldedProjectUnresolvedReadOnlyText
      }
    : {
        title: strings.ShieldedProjectUnresolvedErrorTitle,
        text: strings.ShieldedProjectUnresolvedErrorText
      }
}
