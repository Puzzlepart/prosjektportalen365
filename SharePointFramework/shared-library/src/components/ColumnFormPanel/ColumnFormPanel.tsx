import { Combobox, Input, Option, Switch } from '@fluentui/react-components'
import strings from 'SharedLibraryStrings'
import React, { FC } from 'react'
import { getComboboxExpandIconProps } from '../../util/getComboboxExpandIconProps'
import { BasePanel } from '../BasePanel'
import { ColumnSearchPropertyField } from '../ColumnSearchPropertyField'
import { FieldContainer } from '../FieldContainer'
import { ColumnDataTypeField } from '../ItemColumn/ColumnDataTypeField'
import { UserMessage } from '../UserMessage'
import styles from './ColumnFormPanel.module.scss'
import { ColumnFormPanelFooter } from './ColumnFormPanelFooter'
import { lockedWhenEditing } from './lockedWhenEditing'
import { IColumnFormPanelProps } from './types'
import { useColumnFormPanel } from './useColumnFormPanel'

/**
 * Adds or edits a column of a configuration list (the portfolio overview's «Prosjektkolonner»,
 * the aggregated overview's «Prosjektinnholdskolonner»): its order, names, search property,
 * widths, how it renders, and what the list adds (the pages it shows on, filtering, its
 * category). The list says how its columns are written (`IColumnFormList`).
 */
export const ColumnFormPanel: FC<IColumnFormPanelProps> = (props) => {
  const { list } = props
  const {
    column,
    setColumn,
    setColumnData,
    isEditing,
    isSaveDisabled,
    propertyInUseMessage,
    isDeleteDisabled,
    deleteDisabledReason,
    visibility,
    visibilityText,
    onVisibilityChange,
    isGroupable,
    isRefinable,
    persistRenderGlobally,
    setPersistRenderGlobally,
    saveError,
    onDismiss,
    onSave,
    onDeleteColumn,
    findMatchingSearchProperty
  } = useColumnFormPanel(props)
  const isSortOrderLocked = !!list.sortOrder.lockedWhenEditing && isEditing

  return (
    <BasePanel
      open={props.open}
      headerText={isEditing ? strings.ColumnFormEditHeaderText : strings.ColumnFormNewHeaderText}
      footer={
        <ColumnFormPanelFooter
          onSave={onSave}
          onCancel={onDismiss}
          onDeleteColumn={onDeleteColumn}
          isEditing={isEditing}
          isSaveDisabled={isSaveDisabled}
          saveDisabledReason={propertyInUseMessage}
          isDeleteDisabled={isDeleteDisabled}
          deleteDisabledReason={deleteDisabledReason}
          deleteConfirmation={list.deleteConfirmation}
        />
      }
      onClose={onDismiss}
      isLightDismiss={true}
    >
      <div className={styles.content}>
        {saveError && (
          <UserMessage
            intent='error'
            title={strings.ColumnFormErrorTitle}
            text={saveError.message}
          />
        )}
        <FieldContainer
          iconName='NumberSymbolSquare'
          label={strings.ColumnFormSortOrderLabel}
          description={
            list.sortOrder.lockedWhenEditing
              ? lockedWhenEditing(strings.ColumnFormSortOrderDescription, isEditing)
              : strings.ColumnFormSortOrderDescription
          }
        >
          <Input
            value={column.get('sortOrder')?.toString() ?? ''}
            type='number'
            // As text: with a min and a max, VoiceOver read the place in the range («58,3 %»).
            aria-valuetext={column.get('sortOrder')?.toString()}
            min={list.sortOrder.min}
            max={list.sortOrder.max}
            step={2}
            readOnly={isSortOrderLocked}
            onChange={(_, data) => setColumn('sortOrder', parseInt(data.value))}
            placeholder={strings.ColumnFormTextFieldPlaceholder}
          />
        </FieldContainer>
        <FieldContainer
          iconName='TextNumberFormat'
          label={strings.ColumnFormInternalNameLabel}
          description={lockedWhenEditing(strings.ColumnFormInternalNameDescription, isEditing)}
          required={true}
        >
          <Input
            value={column.get('internalName')}
            readOnly={isEditing}
            onChange={(_, data) => setColumn('internalName', data.value)}
            placeholder={strings.ColumnFormTextFieldPlaceholder}
            onBlur={findMatchingSearchProperty}
          />
        </FieldContainer>
        <FieldContainer
          iconName='DatabaseSearch'
          label={strings.ColumnFormSearchPropertyLabel}
          description={lockedWhenEditing(strings.ColumnFormSearchPropertyDescription, isEditing)}
          required={true}
          validationState={propertyInUseMessage ? 'error' : undefined}
          validationMessage={propertyInUseMessage}
        >
          <ColumnSearchPropertyField
            placeholder={strings.ColumnFormSearchPropertyPlaceholder}
            value={column.get('fieldName')}
            onChange={(value) => setColumn('fieldName', value)}
            readOnly={isEditing}
          />
        </FieldContainer>
        <FieldContainer
          iconName='TextNumberFormat'
          label={strings.ColumnFormDisplayNameLabel}
          description={list.displayNameDescription}
          required={true}
        >
          <Input
            value={column.get('name')}
            onChange={(_, data) => setColumn('name', data.value)}
            placeholder={strings.ColumnFormTextFieldPlaceholder}
          />
        </FieldContainer>
        <FieldContainer
          iconName='NumberSymbolSquare'
          label={strings.ColumnFormMinWidthLabel}
          description={strings.ColumnFormMinWidthDescription}
        >
          <Input
            value={column.get('minWidth')?.toString() ?? ''}
            type='number'
            aria-valuetext={column.get('minWidth')?.toString()}
            min={40}
            // Not past the default width, as the field's description says.
            max={column.get('maxWidth') ?? 400}
            step={2}
            onChange={(_, data) => setColumn('minWidth', parseInt(data.value))}
            placeholder={strings.ColumnFormTextFieldPlaceholder}
          />
        </FieldContainer>
        <FieldContainer
          iconName='NumberSymbolSquare'
          label={strings.ColumnFormMaxWidthLabel}
          description={strings.ColumnFormMaxWidthDescription}
        >
          <Input
            value={column.get('maxWidth')?.toString() ?? ''}
            type='number'
            aria-valuetext={column.get('maxWidth')?.toString()}
            min={column.get('minWidth') ?? 40}
            max={1000}
            step={2}
            onChange={(_, data) => setColumn('maxWidth', parseInt(data.value))}
            placeholder={strings.ColumnFormTextFieldPlaceholder}
          />
        </FieldContainer>
        <ColumnDataTypeField
          label={strings.ColumnFormRenderLabel}
          description={list.renderDescription}
          defaultSelectedKey={column.get('dataType')}
          onChange={(renderAs) => setColumnData('renderAs', renderAs)}
          dataTypeProperties={column.get('data')?.dataTypeProperties ?? {}}
          onDataTypePropertiesChange={(properties) =>
            setColumnData('dataTypeProperties', properties)
          }
          persistRenderGloballyField={
            list.persistRenderGlobally
              ? {
                  defaultChecked: persistRenderGlobally || !isEditing,
                  onChange: (_, data) => setPersistRenderGlobally(!!data.checked),
                  hidden: !isEditing,
                  disabled: column.get('fieldName') === 'Title'
                }
              : undefined
          }
        />
        {list.visibilityOptions && (
          <FieldContainer
            iconName='Eye'
            label={strings.ColumnFormVisibilityLabel}
            description={strings.ColumnFormVisibilityDescription}
          >
            <Combobox
              selectedOptions={visibility}
              value={visibilityText}
              multiselect
              placeholder={strings.ColumnFormMultiChoicePlaceholder}
              expandIcon={getComboboxExpandIconProps()}
              onOptionSelect={onVisibilityChange}
            >
              {list.visibilityOptions.map((choice) => (
                <Option key={choice.value} value={choice.value}>
                  {choice.text}
                </Option>
              ))}
            </Combobox>
          </FieldContainer>
        )}
        {list.refinable && (
          <FieldContainer
            iconName='Filter'
            label={strings.ColumnFormIsRefinableLabel}
            description={strings.ColumnFormIsRefinableDescription}
          >
            <Switch
              checked={isRefinable}
              onChange={(_, data) => setColumn('isRefinable', data.checked)}
            />
          </FieldContainer>
        )}
        <FieldContainer
          iconName='GroupList'
          label={strings.ColumnFormIsGroupableLabel}
          description={strings.ColumnFormIsGroupableDescription}
        >
          <Switch
            checked={isGroupable}
            onChange={(_, data) => setColumn('isGroupable', data.checked)}
          />
        </FieldContainer>
        {list.category !== undefined && (
          <FieldContainer
            iconName='GroupList'
            label={strings.ColumnFormCategoryLabel}
            description={`${strings.ColumnFormCategoryDescription} ${strings.ColumnFormReadOnlyFromDataSourceText}`}
          >
            {/* Read-only, not disabled: the keyboard reaches it and its value can be read. */}
            <Input value={list.category} readOnly />
          </FieldContainer>
        )}
      </div>
    </BasePanel>
  )
}
