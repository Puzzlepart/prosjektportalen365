import { useTelemetry } from 'pp365-shared-library/lib/telemetry'
import { useIdeaModuleContext } from './context'

/**
 * Reads an idea again after the module has saved it, as the list read gives its rows; what was
 * saved, if it cannot be read, so the module still shows it. A failed read is counted once, by its
 * code.
 */
export function useIdeaReadBack() {
  const { props, process, list } = useIdeaModuleContext()
  const telemetry = useTelemetry()
  /**
   * @param id The idea's id
   * @param fallback What the module knows of the idea
   */
  return async (id: number, fallback: Record<string, any>): Promise<Record<string, any>> => {
    try {
      return await props.dataAdapter.getIdea(process, id, list.listColumns)
    } catch (readError) {
      telemetry.trackError(readError)
      return { ...fallback, Id: id }
    }
  }
}
