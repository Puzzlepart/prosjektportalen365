import { HelpContentModel, IGitHubRelease, InstallationEntry } from 'extensions/footer/types'
import { PageContext } from '@microsoft/sp-page-context'

/** Installation data, lazy loaders and visibility settings for the persistent footer. */
export interface IFooterProps {
  /**
   * Installation entries from the installation log list
   */
  installEntries: InstallationEntry[]

  /**
   * Loads releases from GitHub
   */
  loadGitHubReleases: () => Promise<IGitHubRelease[]>

  /**
   * Loads help content to display in the footer
   */
  loadHelpContent: () => Promise<HelpContentModel[]>

  /**
   * Loads links to display in the footer
   */
  loadLinks: () => Promise<{ Url: string; Description: string; Level?: string }[]>

  /**
   * Page context object
   */
  pageContext: PageContext

  /**
   * Path of the page the footer is on (`window.location.pathname`). The help belongs to the
   * page, and the footer stays mounted across client-side navigations, so a new path loads it
   * again.
   */
  pagePath?: string

  /**
   * The URL to the portal root
   */
  portalUrl: string

  /**
   * Use the assistant
   */
  useAssistant: boolean

  /**
   * Whether the current user has access to the assistant
   */
  hasAssistantAccess: boolean

  /**
   * The assistant endpoint URL
   */
  assistantEndpointUrl: string

  /**
   * Whether or not to show the footer
   */
  showFooter: boolean

  /**
   * Whether to use the footer's minimized layout.
   */
  minimizeFooter: boolean

  /**
   * Loads favorite projects (followed sites) for the current user
   */
  loadFavoriteProjects: () => Promise<{ name: string; url: string }[]>

  /**
   * Whether the hub sends diagnostic reports (level 4 of usage statistics), as the gate answers
   * when the footer renders. Site administrators then see «Diagnostikk er på».
   */
  diagnosticsOn?: boolean
}
