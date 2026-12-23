import { fireEvent, render, screen } from '@testing-library/react'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import React, { useState } from 'react'
import { renderCollectionCodeField, renderThemedPanelBody } from '.'

const FIELD = { id: 'fieldFilter', title: 'Feltfilter (JSON)', placeholder: '{ "felt": "verdi" }' }

/** A row of PnP's collection: it keeps the item, renders the field with it, and empties it once added. */
const Row = ({ onUpdate }: { onUpdate: jest.Mock }) => {
  const [item, setItem] = useState<Record<string, string>>({ fieldFilter: null })
  return (
    <>
      {renderCollectionCodeField(FIELD, item[FIELD.id], (fieldId, value) => {
        onUpdate(fieldId, value)
        setItem({ [fieldId]: value })
      })}
      <button onClick={() => setItem({ fieldFilter: null })}>Legg til</button>
    </>
  )
}

const field = () => screen.getByLabelText('Feltfilter (JSON)')

describe('CollectionCodeField', () => {
  it("is a growing field for code, named by the collection's field", async () => {
    const { container } = render(renderThemedPanelBody({}, () => <Row onUpdate={jest.fn()} />))
    expect(field().closest('.growingTextarea')).toBeInTheDocument()
    expect(field()).toHaveClass('monospace')
    expect(field()).toHaveAttribute('spellcheck', 'false')
    expect(field()).toHaveAttribute('placeholder', FIELD.placeholder)
    expect(field()).toHaveValue('')
    expect(await axeComponent(container)).toHaveNoViolations()
  })

  it('stores what is typed on the row, and is empty again once the row has been added', () => {
    const onUpdate = jest.fn()
    render(renderThemedPanelBody({}, () => <Row onUpdate={onUpdate} />))
    fireEvent.change(field(), { target: { value: '{ "a": 1 }' } })
    expect(onUpdate).toHaveBeenCalledWith('fieldFilter', '{ "a": 1 }')
    expect(field()).toHaveValue('{ "a": 1 }')
    fireEvent.click(screen.getByText('Legg til'))
    expect(field()).toHaveValue('')
  })

  it("wraps the panel's own body in one theme for all its rows", () => {
    const props = { headerText: 'Faner' }
    const { container } = render(
      renderThemedPanelBody(props, (panel) => (
        <>
          <p>{panel.headerText}</p>
          <Row onUpdate={jest.fn()} />
        </>
      ))
    )
    expect(container.querySelectorAll('.fui-FluentProvider')).toHaveLength(1)
    expect(screen.getByText('Faner').closest('.fui-FluentProvider')).toContainElement(field())
  })
})
