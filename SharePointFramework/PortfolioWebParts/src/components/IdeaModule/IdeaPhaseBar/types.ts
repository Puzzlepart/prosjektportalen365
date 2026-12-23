import { FluentIconName } from 'pp365-shared-library'
import { IdeaStage } from '../types'

/**
 * A phase of the idea phase bar, as the bar shows it.
 */
export interface IIdeaPhaseStep {
  /**
   * The phase, or `rejected`.
   */
  stage: IdeaStage

  /**
   * The phase's name, from the strings.
   */
  name: string

  /**
   * The icon shown before the name.
   */
  iconName: FluentIconName

  /**
   * Whether the idea has been through the phase, is in it, or has it ahead.
   */
  state: 'done' | 'current' | 'remaining'

  /**
   * The same in words, for screen readers; none for the phase the idea is in, which is marked as
   * the current step.
   */
  stateText?: string
}
