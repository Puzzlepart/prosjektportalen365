import { useId } from '@fluentui/react-components'
import resource from 'SharedResources'
import { useContext } from 'react'
import { FooterContext } from '../context'

/**
 * Whether the footer shows that diagnostics are on, and where the level is changed. The mark is
 * shown to site administrators only, as the configuration link is, while the hub is at level 4
 * of usage statistics (`IFooterProps.diagnosticsOn`).
 */
export function useDiagnosticsMark(): {
  isShown: boolean
  settingsUrl: string
  fluentProviderId: string
} {
  const { props } = useContext(FooterContext)
  const fluentProviderId = useId('fp-footer-diagnostics-mark')
  const isSiteAdmin = props.pageContext?.legacyPageContext?.isSiteAdmin === true
  return {
    isShown: props.diagnosticsOn === true && isSiteAdmin,
    settingsUrl: `${props.portalUrl}/${resource.Lists_Global_Settings_Url}`,
    fluentProviderId
  }
}
