import { FluentIconName } from 'pp365-shared-library'
import { IIdeaLink } from '../useLinkTo'

/** A view of the ideas on the start page: a card, or a row among the queues, both one link. */
export interface IIdeaViewLink extends IIdeaLink {
  /**
   * The view's key, which gives the link the focus back when the view closes.
   */
  key: string

  title: string

  /**
   * What the view holds, read after the link's name: «Ideer uten anbefaling…».
   */
  description: string

  /**
   * The id of the description, which describes the link.
   */
  descriptionId: string

  /**
   * How many ideas the view holds.
   */
  count: number

  /**
   * The link's name, its title and count: «Mine ideer 7 ideer».
   */
  label: string

  iconName: FluentIconName
}
