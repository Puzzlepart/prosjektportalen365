import { Dropdown, Option } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import { FieldContainer } from 'pp365-shared-library'
import React, { FC } from 'react'
import { PROCESS_FOCUS_TARGET } from '../focusTargets'
import styles from './IdeaProcessPicker.module.scss'
import { useIdeaProcessPicker } from './useIdeaProcessPicker'

/**
 * «Idéprosess»: the process the module shows, in a dropdown of those the user can read (D93), on
 * the start page and beside the message of a process not moved yet. Nothing where there is only
 * one.
 */
export const IdeaProcessPicker: FC = () => {
  const { isShown, processes, dropdownProps } = useIdeaProcessPicker()
  if (!isShown) return null
  return (
    <div className={styles.processPicker}>
      <FieldContainer label={strings.Idea.ProcessPickerLabel}>
        <Dropdown {...dropdownProps} {...{ [PROCESS_FOCUS_TARGET]: '' }}>
          {processes.map(({ id, title }) => (
            <Option key={id} value={String(id)} text={title}>
              {title}
            </Option>
          ))}
        </Dropdown>
      </FieldContainer>
    </div>
  )
}
