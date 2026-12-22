import { useProjectInformationContext } from '../../context'
import { IProjectPropertyProps } from './types'

/**
 * Resolves a project property's display mode, and the phase's text, which the read view shows for
 * the phase in place of the term.
 */
export function useProjectProperty(props: IProjectPropertyProps) {
  const context = useProjectInformationContext()
  const phaseText = context.state.data.fieldValues?.get<string>('GtProjectPhaseText', {
    format: 'text',
    defaultValue: ''
  })
  const displayMode = props.displayMode ?? context.props.displayMode

  return { displayMode, phaseText }
}
