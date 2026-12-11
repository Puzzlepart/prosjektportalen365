import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  Button,
  Divider
} from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import { getFluentIcon, ListItemView, UserMessage } from 'pp365-shared-library'
import React, { FC } from 'react'
import { EDIT_FOCUS_TARGET, TITLE_FOCUS_TARGET } from '../IdeaForm/useIdeaForm'
import { IdeaPhaseBar } from '../IdeaPhaseBar'
import styles from './IdeaPage.module.scss'
import { useIdeaPage } from './useIdeaPage'

/**
 * An idea's page: the phase bar, the title, «Rediger» and «Slett» for those who may (D19), the
 * fields in the groups of the content type «Idé» through the shared item view, and the status
 * from the recommendation or the decision. Once the idea is in processing, its registration and
 * recommendation fold away above the processing.
 * An idea the address names but the list does not have is said not to be found.
 */
export const IdeaPage: FC = () => {
  const {
    idea,
    columns,
    openItems,
    handleToggle,
    canEdit,
    canDelete,
    openEdit,
    deleteIdea,
    isInProcessing,
    statusColumns,
    statusStyle
  } = useIdeaPage()

  if (!idea) {
    return (
      <div className={styles.ideaPage}>
        <UserMessage
          title={strings.Idea.NoIdeaFoundTitle}
          text={strings.Idea.NoIdeaFoundErrorMessage}
          intent='warning'
        />
      </div>
    )
  }

  return (
    <div className={styles.ideaPage}>
      <div className={styles.ideaHeader}>
        <IdeaPhaseBar />
        {/* Below the page's title, as a web part's heading is (WCAG 1.3.1). Focusable from code,
            for «Se idéen» in the receipt. */}
        <h2 className={styles.ideaTitle} tabIndex={-1} {...{ [TITLE_FOCUS_TARGET]: '' }}>
          {idea.item.Title}
        </h2>
        {(canEdit || canDelete) && (
          <div className={styles.actions}>
            {canEdit && (
              <Button
                icon={getFluentIcon('Edit', { size: 20 })}
                onClick={openEdit}
                {...{ [EDIT_FOCUS_TARGET]: '' }}
              >
                {strings.Idea.EditIdeaText}
              </Button>
            )}
            {canDelete && (
              <Button icon={getFluentIcon('Delete', { size: 20 })} onClick={deleteIdea}>
                {strings.Idea.DeleteIdeaText}
              </Button>
            )}
          </div>
        )}
      </div>
      {isInProcessing ? (
        <>
          <Accordion openItems={openItems} onToggle={handleToggle} multiple collapsible>
            <AccordionItem value='registration'>
              <AccordionHeader
                className={styles.accordion}
                size='large'
                icon={getFluentIcon('Lightbulb')}
              >
                {strings.Idea.RegisteredIdeaTitle}
              </AccordionHeader>
              <AccordionPanel style={{ margin: 0 }}>
                <div className={styles.fields}>
                  <ListItemView
                    item={idea.item}
                    columns={[...columns.registration, ...columns.recommendation]}
                    showTitle={false}
                  />
                </div>
              </AccordionPanel>
            </AccordionItem>
          </Accordion>
          <Divider />
          <div className={styles.fields}>
            <ListItemView item={idea.item} columns={columns.processing} showTitle={false} />
          </div>
        </>
      ) : (
        <div className={styles.fields}>
          <ListItemView item={idea.item} columns={columns.registration} showTitle={false} />
        </div>
      )}
      <div className={styles.statusSection} style={statusStyle}>
        <h3 className={styles.statusTitle}>{strings.Idea.StatusTitle}</h3>
        <div className={styles.fields}>
          <ListItemView item={idea.item} columns={statusColumns} showTitle={false} />
        </div>
      </div>
    </div>
  )
}
