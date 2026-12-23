import { TextareaProps } from '@fluentui/react-components'

/**
 * Fluent's `Textarea` without what the growing field decides itself.
 */
export interface IGrowingTextareaProps extends Omit<
  TextareaProps,
  'as' | 'className' | 'onPointerDown' | 'resize' | 'root' | 'rows' | 'size' | 'style' | 'textarea'
> {
  /**
   * How many lines the field opens to while it is in use: the column's own number of lines
   * (`NumLines`) for a SharePoint field. Defaults to 3.
   */
  lines?: number

  /**
   * Shows the text in characters of the same width, for code such as JSON or HTML.
   */
  monospace?: boolean
}
