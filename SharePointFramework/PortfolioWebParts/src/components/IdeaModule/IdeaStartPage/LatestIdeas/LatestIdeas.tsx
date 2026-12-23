import { Link } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import { IListColumn, ListGrid, renderItemColumn } from 'pp365-shared-library'
import React, { FC } from 'react'
import { PHASE_COLUMN_KEY } from '../../phaseColumn'
import { PhaseTag } from '../../PhaseTag'
import styles from './LatestIdeas.module.scss'
import { ILatestIdeasProps } from './types'
import { useLatestIdeas } from './useLatestIdeas'

/**
 * «Mine siste ideer» on the start page: the ideas of the user's own changed last, in the shared
 * table, each by its title, which opens it, its phase and when it was changed. The rows are those
 * the module has read, so it asks SharePoint for nothing more.
 */
export const LatestIdeas: FC<ILatestIdeasProps> = ({ ideas }) => {
  const { items, columns, ideaLink } = useLatestIdeas(ideas)

  const renderCell = (item: Record<string, any>, _index: number, column: IListColumn) => {
    if (column.key === PHASE_COLUMN_KEY) return <PhaseTag name={item[PHASE_COLUMN_KEY]} />
    const content = renderItemColumn(item, column)
    return column.fieldName === 'Title' ? <Link {...ideaLink(item)}>{content}</Link> : content
  }

  return (
    <section className={styles.latestIdeas}>
      <h3 className={styles.heading}>{strings.Idea.LatestIdeasHeading}</h3>
      <div className={styles.list}>
        <ListGrid
          title={strings.Idea.LatestIdeasHeading}
          items={items}
          columns={columns}
          getRowId={(item) => item.Id}
          selectionMode='none'
          renderCell={renderCell}
          embedded
          justified
        />
      </div>
    </section>
  )
}
