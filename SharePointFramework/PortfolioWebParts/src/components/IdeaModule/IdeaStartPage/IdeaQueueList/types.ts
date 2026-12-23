import { IIdeaViewLink } from '../types'

/** Props for `IdeaQueueList`. */
export interface IIdeaQueueListProps {
  /**
   * The queues, in the flow's order, each with its number of ideas and its link.
   */
  queues: IIdeaViewLink[]
}
