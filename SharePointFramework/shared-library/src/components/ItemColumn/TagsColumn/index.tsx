import { stringIsNullOrEmpty } from '@pnp/core'
import strings from 'SharedLibraryStrings'
import React from 'react'
import { textField } from '../ColumnDataTypeField'
import { ColumnRenderComponent } from '../types'
import { ITagsColumnProps } from './types'
import {
  EarthFilled,
  GlobeLocationFilled,
  TagFilled,
  TagMultipleFilled
} from '@fluentui/react-icons'
import { PhaseArrowFilled } from '../../../icons/phaseArrowIcon'
import { OverflowTagMenu } from '../../OverflowTagMenu'
import styles from './TagsColumn.module.scss'
import { withDefaults } from '../../../util'

const TAGS_COLUMN_DEFAULT_PROPS: Partial<ITagsColumnProps> = {
  valueSeparator: ';'
}

/**
 * Displays separated column values as tags with an overflow menu.
 */
export const TagsColumn: ColumnRenderComponent<ITagsColumnProps> = (incomingProps) => {
  const props = withDefaults(incomingProps, TAGS_COLUMN_DEFAULT_PROPS)
  if (!props.columnValue) return null

  let icon = TagMultipleFilled

  switch (props.column['internalName']) {
    case 'GtProjectServiceArea':
      icon = GlobeLocationFilled
      break
    case 'GtProjectType':
      icon = TagMultipleFilled
      break
    case 'GtUNSustDevGoals':
      icon = EarthFilled
      break
    case 'GtProjectPhase':
      icon = PhaseArrowFilled
      break
    default:
      icon = TagFilled
      break
  }

  const tags: string[] = props.columnValue
    .split(props.valueSeparator)
    .filter((t) => !stringIsNullOrEmpty(t))

  return (
    <div className={styles.root}>
      <OverflowTagMenu tags={tags.map((tag) => tag && tag)} icon={icon} />
    </div>
  )
}

TagsColumn.key = 'tags'
TagsColumn.id = 'Tags'
TagsColumn.displayName = strings.ColumnRenderOptionTags
TagsColumn.iconName = 'Tag'
TagsColumn.getDataTypeProperties = (onChange, dataTypeProperties: Record<string, any>) => [
  textField({
    label: strings.ColumnRenderOptionTagsValueSeparatorLabel,
    description: strings.ColumnRenderOptionTagsValueSeparatorDescription,
    placeholder: TAGS_COLUMN_DEFAULT_PROPS.valueSeparator,
    value: dataTypeProperties.valueSeparator,
    onChange: (value) => onChange('valueSeparator', value)
  })
]
