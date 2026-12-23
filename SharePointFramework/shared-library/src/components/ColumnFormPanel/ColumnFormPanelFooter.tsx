import { Button, useRestoreFocusTarget } from '@fluentui/react-components'
import strings from 'SharedLibraryStrings'
import React, { FC } from 'react'
import { useConfirmationDialog } from '../ConfirmDialog'
import styles from './ColumnFormPanel.module.scss'

/**
 * The column panel's footer: save, cancel, and delete after a question.
 */
export interface IColumnFormPanelFooterProps {
  onSave: () => Promise<void>
  onCancel: () => void
  onDeleteColumn: () => Promise<void>
  isEditing: boolean
  isSaveDisabled: boolean
  /**
   * Why save is disabled, when it is not that the form is incomplete.
   */
  saveDisabledReason?: string
  isDeleteDisabled?: boolean
  deleteDisabledReason?: string
  /**
   * The question a deletion asks first.
   */
  deleteConfirmation: { title: string; subText: string }
}

/**
 * Save, cancel, and delete after the list's question, each telling why when it cannot be used.
 */
export const ColumnFormPanelFooter: FC<IColumnFormPanelFooterProps> = (props) => {
  const [confirmDeleteDialog, getConfirmDeleteResponse] = useConfirmationDialog()
  // The question opens from state: delete is where the focus goes back as it closes. Else Fluent
  // gives it to the latest restore target, the column header behind the panel (WCAG 2.4.3).
  const restoreFocusTarget = useRestoreFocusTarget()
  return (
    <div className={styles.footer}>
      <Button
        onClick={props.onSave}
        // Focusable while it cannot save, with what it needs: a disabled button is skipped by the
        // keyboard (WCAG 2.1.1, 3.3.2).
        disabledFocusable={props.isSaveDisabled}
        title={
          props.isSaveDisabled
            ? (props.saveDisabledReason ?? strings.ColumnFormSaveDisabledReason)
            : undefined
        }
        appearance='primary'
      >
        {strings.ColumnFormSaveButtonLabel}
      </Button>
      <Button onClick={props.onCancel}>{strings.ColumnFormCancelButtonLabel}</Button>
      {props.isEditing && (
        <Button
          {...restoreFocusTarget}
          onClick={async () => {
            const response = await getConfirmDeleteResponse({
              title: props.deleteConfirmation.title,
              subText: props.deleteConfirmation.subText,
              responses: [
                [strings.ColumnFormDeleteConfirmLabel, true, true],
                [strings.ColumnFormDeleteAbortLabel, false, false]
              ]
            })
            if (response) void props.onDeleteColumn()
          }}
          disabledFocusable={props.isDeleteDisabled}
          title={props.isDeleteDisabled ? props.deleteDisabledReason : undefined}
        >
          {strings.ColumnFormDeleteButtonLabel}
        </Button>
      )}
      {confirmDeleteDialog}
    </div>
  )
}
