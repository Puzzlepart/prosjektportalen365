import { stringIsNullOrEmpty } from '@pnp/core'
import { getObjectValue as get } from '../../util'
import React, { ComponentType, ReactNode, createElement, useEffect, useMemo } from 'react'
import { ConfigColumn } from './ConfigColumn'
import { ColumnRenderComponentRegistry, useColumnRenderComponentRegistry } from './registry'
import { ColumnRenderComponent, IRenderItemColumnProps } from './types'
import { IListColumn } from '../../types'

/**
 * What a list adds to the cells every list draws.
 */
export interface IRenderItemColumnOptions {
  /**
   * A list's own cells for some of its fields, by the field's name, drawn while the column renders
   * as text: the hub's title cell, which links to the project and opens its information.
   */
  fieldComponents?: Record<string, ComponentType<IRenderItemColumnProps>>
}

/**
 * What a list adds to the shared cell renderer: its own cell types, registered with the shared
 * ones, and its own cells for some of its fields.
 */
export interface IUseOnRenderItemColumnOptions extends IRenderItemColumnOptions {
  /**
   * A list's own cell types (the hub's status report, project information and hub cells).
   */
  components?: ColumnRenderComponent<any>[]
}

/**
 * Renders a field-backed column, the same in every list: its own render function, its display
 * field, its fallback value, the list's own cell for the field, the cell registered for its data
 * type, the colour and icon configured for the value, or else the value. An empty value is an
 * empty cell in every list; until 1.16 the dynamic list showed «-» (D57).
 *
 * @param item The row
 * @param column The column
 * @param options What the list adds
 */
export function renderItemColumn(
  item: Record<string, any>,
  column: IListColumn,
  options: IRenderItemColumnOptions = {}
): ReactNode {
  if (!column.fieldName) return null
  if (column.onRender) return column.onRender(item, undefined, column)
  if (!stringIsNullOrEmpty(column['fieldNameDisplay'])) {
    return get(item, column['fieldNameDisplay'], null)
  }
  const columnValue = item[column.fieldName]
  const dataTypeProperties: Record<string, any> = column.data?.dataTypeProperties ?? {}
  if (!columnValue && column.fieldName !== '-' && dataTypeProperties?.fallbackValue) {
    return dataTypeProperties.fallbackValue
  }
  const columnRenderProps: IRenderItemColumnProps = {
    item,
    column,
    columnValue,
    ...dataTypeProperties
  }
  const dataType = column['dataType'] || column.data?.type || column.data?.renderAs
  // The list's own cell for the field, as long as the column renders it as text.
  const FieldComponent = options.fieldComponents?.[column.fieldName]
  if (FieldComponent && (!dataType || String(dataType).toLowerCase() === 'text')) {
    return createElement(FieldComponent, columnRenderProps)
  }
  const renderFunction = ColumnRenderComponentRegistry.getComponent(dataType as string)
  if (renderFunction) {
    return createElement(renderFunction, columnRenderProps)
  }
  const config = column.data?.config?.[columnValue]
  if (config) {
    return <ConfigColumn {...columnRenderProps} {...config} />
  }
  if (columnValue === null || columnValue === undefined || columnValue === '') {
    return null
  }
  return <span>{String(columnValue)}</span>
}

/**
 * Registers the shared cell types, and the list's own, and supplies a stable list-cell rendering
 * callback. The hub's lists add their own cell types and title cell; the second renderer they had
 * until 1.16 is gone (P22).
 *
 * @param options What the list adds
 */
export const useOnRenderItemColumn = (options: IUseOnRenderItemColumnOptions = {}) => {
  useColumnRenderComponentRegistry()
  useEffect(() => {
    if (options.components?.length) {
      ColumnRenderComponentRegistry.registerMultiple(...options.components)
    }
  }, [])
  return useMemo(
    () => (item?: any, _index?: number, column?: IListColumn) =>
      renderItemColumn(item, column, options),
    []
  )
}
