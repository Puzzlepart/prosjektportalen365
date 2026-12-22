import { Link, Persona, Text } from '@fluentui/react-components'
import {
  ChevronCircleRightFilled,
  EarthFilled,
  GlobeLocationFilled,
  TagFilled,
  TagMultipleFilled
} from '@fluentui/react-icons'
import React, { ReactNode } from 'react'
import strings from 'SharedLibraryStrings'
import { EditableSPField } from '../../../models'
import { IPersonaItem } from '../../../types/PersonaItem'
import { formatDay } from '../../../util/formatDate'
import { OverflowTagMenu } from '../../OverflowTagMenu'

/** The icon of a field's tags: its own for the fields that have one. */
function tagIcon(internalName: string) {
  switch (internalName) {
    case 'GtProjectServiceArea':
      return GlobeLocationFilled
    case 'GtProjectType':
      return TagMultipleFilled
    case 'GtUNSustDevGoals':
      return EarthFilled
    case 'GtProjectPhase':
      return ChevronCircleRightFilled
    default:
      return TagFilled
  }
}

/** A term's name, as the term store or the item's text gives it. */
function termName(tag: any): string | null {
  if (!tag || typeof tag !== 'object') return null
  if ('labels' in tag && Array.isArray(tag.labels) && tag.labels.length > 0) {
    return tag.labels[0]?.name
  }
  return 'name' in tag ? tag.name : null
}

/** A person with the picture hidden: the name is beside it, read once (WCAG 1.1.1). */
function renderPerson(user: IPersonaItem, key?: number) {
  return (
    <Persona
      key={key}
      {...user}
      title={user.text}
      name={user.text}
      size='small'
      avatar={{ 'aria-hidden': true, image: { src: user.imageUrl } }}
      style={{ marginTop: 6 }}
    />
  )
}

/** The text shown for a value that cannot be shown. */
function renderError() {
  return (
    <Text italic size={200} style={{ color: 'var(--colorNeutralForeground4)', marginTop: 6 }}>
      {strings.PropertyValueRenderError}
    </Text>
  )
}

/**
 * A field's value by the field's type: people with their pictures, terms as tags, a link, a
 * day in SharePoint's UI language, a note with its line breaks, and any other value as text.
 *
 * @param model The field, with its value set
 * @param phaseText The phase as text, shown for `GtProjectPhase` in place of the term
 */
export function renderPropertyValue(model: EditableSPField, phaseText?: string): ReactNode {
  const icon = tagIcon(model.internalName)
  const renderTags = (tags: string[]) => (
    <div style={{ marginTop: 6 }}>
      <OverflowTagMenu text={model.displayName} tags={tags} icon={icon} />
    </div>
  )

  if (model.internalName === 'GtProjectPhase' && phaseText) return renderTags([phaseText])

  const renderers: Record<string, (value: any) => ReactNode> = {
    User: ([user]: IPersonaItem[]) => renderPerson(user),
    UserMulti: (users: IPersonaItem[]) => (
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {users.map((user, key) => renderPerson(user, key))}
      </div>
    ),
    TaxonomyFieldTypeMulti: (tags: any[]) => renderTags(tags?.map(termName).filter(Boolean)),
    TaxonomyFieldType: ([tag]: any[]) => renderTags([termName(tag)].filter(Boolean)),
    URL: ({ url, description }) =>
      url ? (
        <div>
          <Link href={url} target='_blank' rel='noopener noreferrer' title={description}>
            {description ?? url}
          </Link>
        </div>
      ) : null,
    Note: (textValue: string) => (
      <div
        title={textValue.replace(/\n/g, '')}
        dangerouslySetInnerHTML={{ __html: textValue.replace(/\n/g, '<br />') }}
      />
    ),
    DateTime: (date: Date) => {
      const text = formatDay(date)
      return <div title={text}>{text}</div>
    }
  }

  try {
    const value = model.getParsedValue<any>()
    if (value === null || value === undefined) return renderError()
    const render = renderers[model.type]
    return render ? render(value) : <div title={value.toString()}>{value as ReactNode}</div>
  } catch (error) {
    console.warn(
      `[PropertyListItem] Failed to render value for field '${model.internalName}':`,
      error
    )
    return renderError()
  }
}
