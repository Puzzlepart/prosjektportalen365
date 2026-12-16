import { render } from '@testing-library/react'
import * as React from 'react'
import { IListColumn } from '../../types'
import { ColumnRenderComponentRegistry } from './registry'
import { ColumnRenderComponent, IRenderItemColumnProps } from './types'
import { renderItemColumn } from './useOnRenderItemColumn'

/**
 * The cell renderer every list shares: an empty value is an empty cell (D57), a value shows as
 * text, a fallback for an empty value where the column gives one, a list's own cell for its field
 * while the column renders as text, the cell registered for the column's type, and the colour and
 * icon configured for a value.
 */
const column = (extra: Record<string, any> = {}) =>
  ({ key: 'Status', fieldName: 'Status', name: 'Status', minWidth: 100, ...extra }) as IListColumn

/** The rendered cell's element, each in a container of its own. */
const cell = (node: React.ReactNode) =>
  render(<div>{node}</div>).container.firstElementChild as HTMLElement

/** A registered cell type, in bold. */
const Bold = Object.assign((props: IRenderItemColumnProps) => <b>{String(props.columnValue)}</b>, {
  key: 'bold',
  id: 'Bold',
  displayName: 'Fet',
  iconName: 'TextBold'
}) as unknown as ColumnRenderComponent<IRenderItemColumnProps>

beforeAll(() => ColumnRenderComponentRegistry.register(Bold))

describe('renderItemColumn', () => {
  it('leaves an empty value an empty cell, where the dynamic list showed «-» (D57)', () => {
    for (const value of [undefined, null, '']) {
      expect(renderItemColumn({ Status: value }, column())).toBeNull()
    }
  })

  it('shows a value as text, and the fallback the column gives for an empty one', () => {
    expect(cell(renderItemColumn({ Status: 'Pågår' }, column())).textContent).toBe('Pågår')
    expect(cell(renderItemColumn({ Status: 0 }, column())).textContent).toBe('0')
    expect(
      renderItemColumn({}, column({ data: { dataTypeProperties: { fallbackValue: 'Ikke satt' } } }))
    ).toBe('Ikke satt')
  })

  it("draws a list's own cell for its field while the column renders as text", () => {
    const Title = (props: IRenderItemColumnProps) => <a href={props.item.url}>{props.item.Title}</a>
    const options = { fieldComponents: { Title } }
    const item = { Title: 'Alfa', url: '/sites/alfa' }
    for (const dataType of ['text', undefined]) {
      const link = cell(
        renderItemColumn(item, column({ key: 'Title', fieldName: 'Title', dataType }), options)
      ).querySelector('a')
      expect(link).toHaveAttribute('href', '/sites/alfa')
    }
    // A title column rendered as another type gets that type's cell.
    expect(
      cell(
        renderItemColumn(
          item,
          column({ key: 'Title', fieldName: 'Title', dataType: 'bold' }),
          options
        )
      ).querySelector('b')
    ).toHaveTextContent('Alfa')
  })

  it("draws the cell registered for the column's type, by its data type or its field's", () => {
    expect(
      cell(renderItemColumn({ Status: 'Pågår' }, column({ dataType: 'bold' }))).querySelector('b')
    ).not.toBeNull()
    expect(
      cell(renderItemColumn({ Status: 'Pågår' }, column({ data: { type: 'bold' } }))).querySelector(
        'b'
      )
    ).not.toBeNull()
  })

  it('draws the colour and icon configured for the value', () => {
    const configured = column({
      data: { config: { Pågår: { color: '#2e7d32', iconName: 'CircleFill', tooltip: '' } } }
    })
    const element = cell(renderItemColumn({ Status: 'Pågår' }, configured))
    expect(element).toHaveTextContent('Pågår')
    expect(element.querySelector('svg')).not.toBeNull()
    // A value without a configuration shows as text.
    expect(cell(renderItemColumn({ Status: 'Ferdig' }, configured)).querySelector('svg')).toBeNull()
  })
})
