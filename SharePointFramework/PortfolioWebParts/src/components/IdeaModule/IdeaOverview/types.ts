/** Whether the overview shows, or is kept behind an idea opened from it. */
export interface IIdeaOverviewProps {
  /**
   * An idea opened from the overview is shown in its place: the overview stays as it was, out of
   * sight and out of reach, until the user comes back to it.
   */
  isBehindIdea?: boolean
}
