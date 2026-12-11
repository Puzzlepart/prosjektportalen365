import { Button } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import { BasePanel, CustomEditPanel } from 'pp365-shared-library'
import React, { FC } from 'react'
import styles from './IdeaForm.module.scss'
import { useIdeaForm } from './useIdeaForm'

/**
 * The idea form in the shared `CustomEditPanel`: «Registrer ny idé» from the start page and
 * «Rediger» from the idea page. After «Registrer» the form closes and the panel shows the receipt
 * (D38), with «Se idéen», «Registrer en til» and «Lukk».
 */
export const IdeaForm: FC = () => {
  const {
    isOpen,
    isNew,
    fields,
    fieldValues,
    panelAdapter,
    targetWeb,
    listId,
    onSubmit,
    error,
    closeForm,
    receipt,
    closeReceipt
  } = useIdeaForm()
  return (
    <>
      {isOpen && (
        <CustomEditPanel
          open
          headerText={isNew ? strings.Idea.NewIdeaTitle : strings.Idea.EditIdeaTitle}
          fields={fields}
          fieldValues={fieldValues}
          dataAdapter={panelAdapter}
          hiddenFields={[]}
          targetWeb={targetWeb}
          targetListId={listId}
          onClose={closeForm}
          submit={{
            onSubmit,
            text: isNew ? strings.Idea.RegisterText : undefined,
            saveProgressText: isNew
              ? strings.Idea.RegisterProgressText
              : strings.Idea.SaveProgressText,
            error
          }}
        />
      )}
      {receipt && (
        <BasePanel
          open
          headerText={strings.Idea.ReceiptTitle}
          onClose={closeReceipt}
          footer={<Button onClick={closeReceipt}>{strings.CloseText}</Button>}
        >
          <div className={styles.receipt}>
            <p className={styles.receiptText}>{receipt.text}</p>
            <div className={styles.receiptActions}>
              <Button appearance='primary' onClick={receipt.showIdea}>
                {strings.Idea.ShowIdeaText}
              </Button>
              <Button onClick={receipt.registerAnother}>{strings.Idea.RegisterAnotherText}</Button>
            </div>
          </div>
        </BasePanel>
      )}
    </>
  )
}
