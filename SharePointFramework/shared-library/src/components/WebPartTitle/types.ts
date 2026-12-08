import { ReactNode } from 'react'

/**
 * Props for the WebPartTitle component.
 */
export interface IWebPartTitleProps {
  title?: string

  /**
   * HTML description shown by the title's information button.
   */
  description?: any

  /**
   * The heading's level: 2 for a web part's title (the default), 3 for a section's title inside a
   * web part, such as the parent projects in the project information.
   */
  headingLevel?: 2 | 3

  /**
   * Shown after the title and its information button, outside the heading, so it is not read as
   * part of the title: the tag that tells a project is shielded (`ShieldedIndicator`).
   */
  indicator?: ReactNode
}
