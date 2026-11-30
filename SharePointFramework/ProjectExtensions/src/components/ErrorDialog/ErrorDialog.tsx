import * as strings from 'ProjectExtensionsStrings'
import React, { FC } from 'react'
import { BaseDialog } from '../@BaseDialog'
import styles from './ErrorDialog.module.scss'
import { IErrorDialogProps } from './types'
import { Button } from '@fluentui/react-components'
import { ErrorReference, UserMessage } from 'pp365-shared-library'

/**
 * Shows setup errors and offers recovery actions for an already configured project. At level 4
 * of usage statistics it shows the reference of the error's report, for the user to quote.
 */
export const ErrorDialog: FC<IErrorDialogProps> = ({
  error,
  version,
  intent = 'error',
  onDismiss,
  onSetupClick,
  showStackAsSubText = false,
  reference
}) => {
  const footer = () => {
    if (error.name === 'AlreadySetup') {
      return (
        <>
          <Button appearance='secondary' onClick={onSetupClick}>
            {strings.ProvisionTemplateText}
          </Button>
          <Button appearance='primary' onClick={onDismiss}>
            {strings.ContinueToProjectText}
          </Button>
        </>
      )
    }
    return (
      <Button appearance='primary' onClick={onDismiss}>
        {strings.CloseModalText}
      </Button>
    )
  }

  return (
    <BaseDialog
      version={version}
      title={error.message}
      containerClassName={styles.root}
      onDismiss={onDismiss}
      footer={footer()}
    >
      {/* One or the other: a message bar announces itself when it mounts, hidden or not. */}
      {showStackAsSubText ? (
        <>
          <p className={styles.subText}>{error.stack}</p>
          <ErrorReference reference={reference} />
        </>
      ) : (
        <UserMessage text={error.stack} intent={intent} reference={reference} />
      )}
    </BaseDialog>
  )
}
