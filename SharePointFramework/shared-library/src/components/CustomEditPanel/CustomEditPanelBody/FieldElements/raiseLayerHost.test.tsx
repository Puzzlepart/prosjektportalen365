import { act, fireEvent, render, screen } from '@testing-library/react'
import * as React from 'react'
import { raiseLayerHost, raiseLayerHostProps } from './raiseLayerHost'

/**
 * A page with the children of `<body>` named in `ids`, in that order, and a picker inside «drawer».
 */
function page(ids: string[]): HTMLElement {
  document.body.innerHTML = ids.map((id) => `<div id="${id}"></div>`).join('')
  const picker = document.createElement('div')
  document.getElementById('drawer')?.appendChild(document.createElement('div')).appendChild(picker)
  return picker
}

function order(): string[] {
  return Array.from(document.body.children).map((child) => child.id)
}

describe('raiseLayerHost', () => {
  it("moves the layer host to just after the drawer the picker is in, so the picker's panel opens in front of it", () => {
    const picker = page(['root', 'fluent-default-layer-host', 'drawer', 'other'])
    raiseLayerHost(picker)
    expect(order()).toEqual(['root', 'drawer', 'fluent-default-layer-host', 'other'])
  })

  it('leaves a layer host that already comes after the drawer where it is', () => {
    const picker = page(['root', 'drawer', 'other', 'fluent-default-layer-host'])
    raiseLayerHost(picker)
    expect(order()).toEqual(['root', 'drawer', 'other', 'fluent-default-layer-host'])
  })

  it('does nothing on a page with no layer host, where Fluent makes one last in the page', () => {
    const picker = page(['root', 'drawer'])
    raiseLayerHost(picker)
    expect(order()).toEqual(['root', 'drawer'])
  })
})

describe('raiseLayerHostProps', () => {
  /**
   * A page with the layer host before the drawer, and in the drawer an element with the props
   * around a button, as the field has them around PnP's picker and its «Tag» button.
   */
  function pageWithPicker(): HTMLElement {
    document.body.innerHTML = '<div id="fluent-default-layer-host"></div><div id="drawer"></div>'
    render(
      <div {...raiseLayerHostProps}>
        <button type='button'>Velg termer</button>
      </div>,
      { container: document.getElementById('drawer').appendChild(document.createElement('div')) }
    )
    return screen.getByRole('button', { name: 'Velg termer' })
  }

  it('raises the layer host as something in the picker takes the focus', () => {
    const button = pageWithPicker()
    expect(order()).toEqual(['fluent-default-layer-host', 'drawer'])
    act(() => button.focus())
    expect(order()).toEqual(['drawer', 'fluent-default-layer-host'])
  })

  it('raises the layer host as the picker is pressed, for Safari, where a clicked button takes no focus', () => {
    const button = pageWithPicker()
    fireEvent.pointerDown(button)
    expect(button).not.toHaveFocus()
    expect(order()).toEqual(['drawer', 'fluent-default-layer-host'])
  })
})
