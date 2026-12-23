import { Input, Switch } from '@fluentui/react-components'
import strings from 'SharedLibraryStrings'
import React, { FC } from 'react'
import { BasePanel } from '../BasePanel'
import { FieldContainer } from '../FieldContainer'
import { GrowingTextarea } from '../GrowingTextarea'
import { UserMessage } from '../UserMessage'
import styles from './ViewFormPanel.module.scss'
import { ViewFormPanelFooter } from './ViewFormPanelFooter'
import { IViewFormPanelProps } from './types'
import { useViewFormPanel } from './useViewFormPanel'

/**
 * Adds or edits a view of a list (the portfolio overview's «Porteføljevisninger», the aggregated
 * overview's «Datakilder»): its title, search query and icon, and what the list adds (a sort
 * order, the default and the personal view, the data source shown and kept). The list says how
 * its views are written (`IViewFormList`).
 */
export const ViewFormPanel: FC<IViewFormPanelProps> = (props) => {
  const { list } = props
  const { view, setView, onSave, saveError, defaultViewWarningId } = useViewFormPanel(props)
  const isDefaultViewSetElsewhere = !!list.defaultView?.isSetElsewhere
  return (
    <BasePanel
      open={props.open}
      headerText={props.isEditing ? strings.ViewFormEditHeaderText : strings.ViewFormNewHeaderText}
      footer={<ViewFormPanelFooter onSave={onSave} onCancel={props.onDismiss} />}
      onClose={props.onDismiss}
      isLightDismiss={true}
    >
      <div className={styles.content}>
        {/* Only once a save is refused: a message bar announces itself as it mounts. */}
        {saveError && (
          <UserMessage intent='error' title={strings.ViewFormErrorTitle} text={saveError} />
        )}
        {list.sortOrder && (
          <FieldContainer
            iconName='NumberSymbolSquare'
            label={strings.ViewFormSortOrderLabel}
            description={strings.ViewFormSortOrderDescription}
          >
            <Input
              type='number'
              value={view.sortOrder?.toString() ?? ''}
              // As text: with a min and a max, VoiceOver read the place in the range («58,3 %»).
              aria-valuetext={view.sortOrder?.toString()}
              min={10}
              max={900}
              step={1}
              disabled={view.isDefaultView}
              onChange={(_, data) => setView('sortOrder', parseInt(data.value))}
              placeholder={strings.ViewFormTextFieldPlaceholder}
            />
          </FieldContainer>
        )}
        <FieldContainer
          iconName='TextNumberFormat'
          label={strings.ViewFormTitleLabel}
          description={strings.ViewFormTitleDescription}
          required={true}
        >
          <Input
            value={view.title ?? ''}
            onChange={(_, data) => setView('title', data.value)}
            placeholder={strings.ViewFormTextFieldPlaceholder}
          />
        </FieldContainer>
        <FieldContainer
          iconName='TextAlignLeft'
          label={strings.ViewFormSearchQueryLabel}
          description={list.searchQueryDescription}
          required={true}
        >
          <GrowingTextarea
            value={view.searchQuery ?? ''}
            placeholder={strings.ViewFormTextFieldPlaceholder}
            onChange={(_, data) => setView('searchQuery', data.value)}
          />
        </FieldContainer>
        <FieldContainer
          iconName='Icons'
          label={strings.ViewFormIconNameLabel}
          description={strings.ViewFormIconNameDescription}
        >
          <Input
            value={view.iconName ?? ''}
            onChange={(_, data) => setView('iconName', data.value)}
            placeholder={strings.ViewFormIconPlaceholder}
          />
        </FieldContainer>
        {list.defaultView && (
          <FieldContainer
            iconName='PeopleCommunity'
            label={strings.ViewFormDefaultViewLabel}
            description={strings.ViewFormDefaultViewDescription}
            hidden={view.isPersonalView}
          >
            {/* Focusable while it cannot be changed, and described by why (WCAG 2.1.1, 3.3.2): a
                disabled switch was skipped by Tab, and the warning read apart from it. */}
            <Switch
              checked={!!view.isDefaultView}
              onChange={(_, data) => {
                if (!isDefaultViewSetElsewhere) setView('isDefaultView', data.checked)
              }}
              aria-disabled={isDefaultViewSetElsewhere || undefined}
              aria-describedby={isDefaultViewSetElsewhere ? defaultViewWarningId : undefined}
            />
            {/* Only while the field shows: a message bar announces itself, hidden or not. */}
            {isDefaultViewSetElsewhere && !view.isPersonalView && (
              <div id={defaultViewWarningId}>
                <UserMessage
                  title={strings.ViewFormDefaultViewLabel}
                  text={strings.ViewFormDefaultViewSetWarningMessage}
                  intent='warning'
                />
              </div>
            )}
          </FieldContainer>
        )}
        {list.personalView && (
          <FieldContainer
            iconName='Person'
            label={strings.ViewFormPersonalViewLabel}
            description={strings.ViewFormPersonalViewDescription}
            hidden={view.isDefaultView}
          >
            <Switch
              checked={!!view.isPersonalView}
              onChange={(_, data) => setView('isPersonalView', data.checked)}
            />
          </FieldContainer>
        )}
        {list.dataSource && (
          <>
            <FieldContainer
              iconName='GroupList'
              label={strings.ViewFormDataSourceCategoryLabel}
              description={`${strings.ViewFormDataSourceCategoryDescription} ${strings.ViewFormReadOnlyFromDataSourceText}`}
            >
              {/* Read-only, not disabled: the keyboard reaches it and its value can be read. */}
              <Input value={list.dataSource.category ?? ''} readOnly />
            </FieldContainer>
            <FieldContainer
              iconName='GroupList'
              label={strings.ViewFormDataSourceLevelLabel}
              description={`${strings.ViewFormDataSourceLevelDescription} ${strings.ViewFormReadOnlyFromDataSourceText}`}
            >
              <Input value={list.dataSource.level ?? ''} readOnly />
            </FieldContainer>
          </>
        )}
      </div>
    </BasePanel>
  )
}
