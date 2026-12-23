import { DropdownProps } from '@fluentui/react-components'
import { getDropdownClearButtonProps } from 'pp365-shared-library'
import { useIdeaModuleContext } from '../context'
import { focusMarked, PROCESS_FOCUS_TARGET } from '../focusTargets'

/**
 * Component logic hook for `IdeaProcessPicker`: the processes the user can pick, and the dropdown's
 * props. A process picked shows its start page and is remembered on the device (D7). The dropdown
 * keeps the focus, also where a process not moved yet shows a message in the start page's place
 * and the dropdown is drawn anew (WCAG 2.4.3).
 */
export function useIdeaProcessPicker() {
  const { process, pickableProcesses, chooseProcess } = useIdeaModuleContext()
  const dropdownProps: Partial<DropdownProps> = {
    value: process?.title ?? '',
    selectedOptions: process ? [String(process.id)] : [],
    clearButton: getDropdownClearButtonProps(),
    onOptionSelect: (_event, data) => {
      const picked = pickableProcesses.find(({ id }) => String(id) === data.optionValue)
      if (!picked || picked === process) return
      chooseProcess(picked.id)
      focusMarked(PROCESS_FOCUS_TARGET)
    }
  }
  return {
    isShown: pickableProcesses.length > 1,
    processes: pickableProcesses,
    dropdownProps
  } as const
}
