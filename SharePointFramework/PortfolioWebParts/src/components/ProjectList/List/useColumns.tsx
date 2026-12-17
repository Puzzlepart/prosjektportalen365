import { Avatar, AvatarProps, Link } from '@fluentui/react-components'
import { GlobeLocationFilled, TagMultipleFilled } from '@fluentui/react-icons'
import * as strings from 'PortfolioWebPartsStrings'
import { OverflowTagMenu, ProjectLogo } from 'pp365-shared-library'
import React, { useContext } from 'react'
import _ from 'underscore'
import { getFieldOptionKey } from '../getFieldOptionKey'
import { ProjectMenu } from '../ProjectMenu'
import { ListContext } from './context'
import { IListColumn } from './types'

/**
 * A person's picture beside the name the cell shows: hidden, or the name is read twice, and
 * without the `role` the data adapter gives the person (the field's internal name), which was
 * spread onto the picture as its ARIA role (axe's critical `aria-roles`).
 */
function person(user: AvatarProps | undefined): AvatarProps {
  const { role: _field, ...avatar } = user ?? {}
  return { ...avatar, 'aria-hidden': true }
}

/**
 * Build the project columns for the shared table and hide metadata disabled by the caller. The
 * logo and menu columns have no name and keep their width; the others sort (`useList`).
 */
export const useColumns = (): IListColumn[] => {
  const context = useContext(ListContext)

  const getField = (item: any, field: string) => {
    if (!field || !item?.data) return []
    const fieldValue = item.data[field]
    let values: string[] = []
    if (typeof fieldValue === 'string') {
      values = fieldValue.split(';')
    } else {
      values = []
    }

    if (!values.length || (values.length === 1 && values[0] === '')) {
      const textValue = item.data[`${field}Text`]
      values = textValue ? textValue.split(';') : []
    }

    return values.length ? values : []
  }

  const columnKeys = _.map(context.projectColumns, (col) => ({ key: col.internalName }))

  // A text field, as the web part's defaults are (`GtProjectServiceAreaText`), is its column's.
  const findColumn = (field?: string) => {
    const internalName = getFieldOptionKey(field, columnKeys)
    return _.find(
      context.projectColumns,
      (col) => col.internalName === internalName || col.fieldName === field
    )
  }

  const primaryUserRole =
    findColumn(context.primaryUserField)?.name || strings.PrimaryUserFieldLabel

  const secondaryUserRole =
    findColumn(context.secondaryUserField)?.name || strings.SecondaryUserFieldLabel

  const primaryField = findColumn(context.primaryField)?.name || strings.PrimaryFieldLabel

  const secondaryField = findColumn(context.secondaryField)?.name || strings.SecondaryFieldLabel

  const shouldDisplay = context.shouldDisplay ?? (() => true)

  // A column's text, for the title the cell shows on hover; the cells' own layout is the table's.
  const allColumns: IListColumn[] = [
    {
      key: 'logo',
      name: '',
      minWidth: 48,
      maxWidth: 48,
      isResizable: false,
      onRender: (item) => (
        // The logo beside the title's link: hidden, or the project is read twice.
        <div aria-hidden>
          <ProjectLogo
            title={item.title}
            url={item.url}
            renderMode='list'
            size={context.size !== 'medium' ? '32px' : '48px'}
            fallbackImageUrl={item.templateImageUrl}
          />
        </div>
      )
    },
    {
      key: 'title',
      fieldName: 'title',
      name: strings.TitleLabel,
      minWidth: 100,
      maxWidth: 280,
      onRender: (item) =>
        item.hasUserAccess ? (
          <Link href={item.url} target='_blank' title={item.title}>
            {item.title}
          </Link>
        ) : (
          <span title={item.title}>{item.title}</span>
        )
    },
    {
      key: 'phase',
      fieldName: 'phase',
      name: strings.PhaseLabel,
      minWidth: 100,
      maxWidth: 100,
      // A site that awaits the project setup has no phase yet, and says so where the phase is.
      onRender: (item) => {
        const phase = item.isAwaitingSetup ? strings.AwaitingSetupLabel : item.phase || ''
        return <span title={phase}>{phase}</span>
      }
    },
    {
      key: 'primaryField',
      fieldName: 'primaryField',
      name: primaryField,
      minWidth: 100,
      maxWidth: 180,
      onRender: (item) => {
        const tags = getField(item, context.primaryField)
        // Unnamed: the column's header names the tags, and a cell is read by the name of a list in
        // it, «Prosjekttype» instead of «Anlegg» (prosjektportalen365-testing#137).
        return (
          <OverflowTagMenu
            tags={tags}
            icon={GlobeLocationFilled}
            hidden={!tags.length}
            isTagPreview={true}
          />
        )
      }
    },
    {
      key: 'secondaryField',
      fieldName: 'secondaryField',
      name: secondaryField,
      minWidth: 100,
      maxWidth: 180,
      onRender: (item) => {
        const tags = getField(item, context.secondaryField)
        return (
          <OverflowTagMenu
            tags={tags}
            icon={TagMultipleFilled}
            hidden={!tags.length}
            isTagPreview={true}
          />
        )
      }
    },
    {
      key: 'primaryUserRole',
      fieldName: 'primaryUserRole',
      name: primaryUserRole,
      minWidth: 100,
      maxWidth: 180,
      onRender: (item) => (
        <span title={`${primaryUserRole}: ${item.primaryUser?.name ?? strings.NotSet}`}>
          <Avatar size={context.size !== 'medium' ? 24 : 32} {...person(item.primaryUser)} />{' '}
          {item.primaryUser?.name}
        </span>
      )
    },
    {
      key: 'secondaryUserRole',
      fieldName: 'secondaryUserRole',
      name: secondaryUserRole,
      minWidth: 100,
      maxWidth: 180,
      onRender: (item) => (
        <span title={`${secondaryUserRole}: ${item.secondaryUser?.name ?? strings.NotSet}`}>
          <Avatar size={context.size !== 'medium' ? 24 : 32} {...person(item.secondaryUser)} />{' '}
          {item.secondaryUser?.name}
        </span>
      )
    },
    {
      key: 'actions',
      name: '',
      minWidth: 40,
      maxWidth: 40,
      isResizable: false,
      onRender: (item) =>
        // The quick links lead to pages the setup has not made yet.
        item.isAwaitingSetup ? null : (
          <div style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
            <ProjectMenu
              project={item}
              context={context}
              size={context.size !== 'medium' ? 'small' : 'medium'}
            />
          </div>
        )
    }
  ]

  const metadataKeyByColumnId: Record<string, string> = {
    phase: 'ProjectPhase',
    primaryField: 'PrimaryField',
    secondaryField: 'SecondaryField',
    primaryUserRole: 'PrimaryUserField',
    secondaryUserRole: 'SecondaryUserField'
  }

  return allColumns.filter((col) => {
    const metadataKey = metadataKeyByColumnId[col.key]
    return metadataKey ? shouldDisplay(metadataKey) : true
  })
}
