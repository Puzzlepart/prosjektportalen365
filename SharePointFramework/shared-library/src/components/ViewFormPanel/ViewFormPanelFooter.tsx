import { Button } from '@fluentui/react-components'
import strings from 'SharedLibraryStrings'
import React, { FC } from 'react'
import styles from './ViewFormPanel.module.scss'

/**
 * The view panel's footer: save, none while the view cannot be saved, and cancel.
 */
export interface IViewFormPanelFooterProps {
  onSave?: () => Promise<void>
  onCancel: () => void
}

/**
 * Save or cancel, telling why the view cannot be saved yet.
 */
export const ViewFormPanelFooter: FC<IViewFormPanelFooterProps> = ({ onSave, onCancel }) => (
  <div className={styles.footer}>
    <Button
      onClick={onSave}
      // Focusable while it cannot save, with what it needs: a disabled button is skipped by the
      // keyboard (WCAG 2.1.1, 3.3.2).
      disabledFocusable={!onSave}
      title={onSave ? undefined : strings.ViewFormSaveDisabledReason}
      appearance='primary'
    >
      {strings.ViewFormSaveButtonLabel}
    </Button>
    <Button onClick={onCancel}>{strings.ViewFormCancelButtonLabel}</Button>
  </div>
)
