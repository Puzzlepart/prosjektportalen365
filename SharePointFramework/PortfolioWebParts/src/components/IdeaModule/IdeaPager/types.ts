import { IIdeaLink } from '../useLinkTo'

/**
 * A neighbour of the idea open, as its button shows it.
 */
export interface IIdeaPagerLink extends IIdeaLink {
  /**
   * What the button does, and the neighbour's title: its name and its tooltip.
   */
  label: string

  /**
   * There is no idea that way: the button stays, so the focus and the other button do not move.
   */
  isDisabled: boolean
}
