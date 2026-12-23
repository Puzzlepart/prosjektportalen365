import {
  Avatar,
  AvatarProps,
  PositioningVirtualElement,
  Text,
  Tooltip
} from '@fluentui/react-components'
import strings from 'SharedLibraryStrings'
import React, { FC, useMemo, useState } from 'react'
import { ColumnRenderComponent } from '../types'
import styles from './UserColumn.module.scss'
import { getUserPhoto } from '../../../util'
import { IListColumn, SearchValueType } from '../../../types'
import { IPersonCardPerson, PersonCard } from '../../PersonCard'
import { IPersonSearchColumn, getPersonSearchProperty, parseSearchPeople } from './personSearch'

/**
 * One of several people in a cell, by their initials, the name in a tooltip that shows under the
 * pointer and on focus (WCAG 2.1.1). The tooltip is placed against a stand-in for the initials
 * with no clipping of its own: placed against the initials, Fluent hid it as escaped from the
 * cell, which clips its content, and the name never showed in the hub's lists. For a person whose
 * profile can be fetched, the initials are a button that opens their card (`PersonCard`), named by
 * the same tooltip.
 */
const PersonInitials: FC<{ person: IPersonCardPerson }> = ({ person }) => {
  const [avatar, setAvatar] = useState<HTMLElement | null>(null)
  const target = useMemo<PositioningVirtualElement | undefined>(
    () => (avatar ? { getBoundingClientRect: () => avatar.getBoundingClientRect() } : undefined),
    [avatar]
  )
  if (person.email) {
    return (
      <PersonCard person={person} tooltip={person.name} className={styles.person}>
        <Avatar
          name={person.name}
          image={personPhoto(person.email)}
          size={28}
          color='colorful'
          aria-hidden
        />
      </PersonCard>
    )
  }
  return (
    <Tooltip content={person.name} relationship='label' withArrow positioning={{ target }}>
      <Avatar
        ref={setAvatar}
        name={person.name}
        tabIndex={0}
        className={styles.person}
        size={28}
        color='colorful'
        style={{ marginRight: 4 }}
      />
    </Tooltip>
  )
}

/**
 * A person's picture in a cell: the small size (48 px) for a picture of 28, fetched by the browser
 * only for the rows that show, and after the list (`loading='lazy'`). The initials show until it
 * has come, and stay where there is none.
 *
 * @param email The person's e-mail address or login
 */
function personPhoto(email?: string): AvatarProps['image'] {
  return email ? { src: getUserPhoto(email, 'S'), loading: 'lazy' } : undefined
}

/**
 * Whether a column's values come from search as people (`OWSUSER`): «e-mail | name | …».
 */
function isSearchPerson(column: IListColumn) {
  return (
    column?.data?.searchType === SearchValueType.OWSUSER ||
    (column?.fieldName ?? '').includes('OWSUSER')
  )
}

/**
 * A person in a value: the e-mail address and the name search gives (`OWSUSER`). A column that reads
 * only the names (the overviews' `RefinableString`) finds the address among the people its row has
 * from the column's `OWSUSER` property (`getPersonSearchProperty`), by the name, else it has none.
 *
 * @param value One person's value
 * @param column The column
 * @param rowPeople The people in the row's `OWSUSER` property for the column
 */
function toPerson(
  value: string,
  column: IListColumn,
  rowPeople: IPersonCardPerson[]
): IPersonCardPerson {
  if (isSearchPerson(column)) {
    const [email, name] = value.split(' | ')
    return { name: name ?? email, email: name !== undefined ? email : undefined }
  }
  const name = value.trim()
  const match =
    rowPeople.find((person) => person.name.toLowerCase() === name.toLowerCase()) ??
    (rowPeople.length === 1 ? rowPeople[0] : undefined)
  return { name, email: match?.email }
}

/**
 * Displays people values with avatars and readable names. A person whose e-mail address the row has
 * (from search, `OWSUSER`) is a button that opens a card about them, which fetches the profile as it
 * opens, never as the list loads.
 */
export const UserColumn: ColumnRenderComponent = ({ columnValue, column, item }) => {
  const property = getPersonSearchProperty(column as IPersonSearchColumn)
  const rowPeople = property ? parseSearchPeople(item?.[property]) : []
  const isMultiUser = columnValue?.indexOf(';') !== -1
  if (isMultiUser) {
    return (
      <span>
        {columnValue?.split(';').map((value, key) => (
          <span key={key}>
            {/* The names are only in the tooltips, which show on focus too (WCAG 2.1.1). */}
            <PersonInitials person={toPerson(value, column, rowPeople)} />
          </span>
        ))}
      </span>
    )
  }
  const person = toPerson(columnValue, column, rowPeople)
  return (
    <PersonCard person={person}>
      <span className={styles.avatar}>
        <Avatar
          name={person.name}
          // The name is beside it: read once, not twice (WCAG 1.1.1).
          aria-hidden
          image={personPhoto(person.email)}
          size={28}
          color='colorful'
          style={{ marginRight: 4 }}
        />
        <Text className={styles.truncatedText} size={200} truncate>
          {person.name}
        </Text>
      </span>
    </PersonCard>
  )
}

UserColumn.key = 'user'
UserColumn.id = 'User'
UserColumn.displayName = strings.ColumnRenderOptionUser
UserColumn.iconName = 'Contact'
