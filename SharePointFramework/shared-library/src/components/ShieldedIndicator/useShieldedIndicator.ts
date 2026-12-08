import strings from 'SharedLibraryStrings'
import resource from 'SharedResources'
import { format } from '../../util'

/**
 * The tag's text, and the title and text of what it opens, which names the insight group as the
 * hub's template names it.
 */
export function useShieldedIndicator() {
  return {
    text: strings.ShieldedIndicatorText,
    infoTitle: strings.ShieldedIndicatorInfoTitle,
    infoText: format(
      strings.ShieldedIndicatorInfoText,
      resource.Security_SiteGroup_PortfolioInsight_Title
    )
  }
}
