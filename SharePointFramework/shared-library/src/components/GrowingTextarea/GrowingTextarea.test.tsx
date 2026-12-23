import { Field } from '@fluentui/react-components'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import * as React from 'react'
import { GrowingTextarea } from '.'

/** The field by its label, which ends in «*» when it is required. */
const field = () => screen.getByLabelText(/^Beskrivelse/)
/** The least number of lines the field shows, which the stylesheet turns into its height. */
const lines = () =>
  field().closest<HTMLElement>('.growingTextarea').style.getPropertyValue('--least-lines')
/** Lets a closing that waits run, if there is one. */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 20)))

describe('GrowingTextarea', () => {
  it('shows two lines, its own number while it has the focus, and is as it was when the focus leaves', async () => {
    render(
      <Field label='Beskrivelse'>
        <GrowingTextarea lines={6} />
      </Field>
    )
    expect(lines()).toBe('2')
    act(() => field().focus())
    expect(lines()).toBe('6')
    // What the browser writes when the user drags the corner.
    field().style.height = '300px'
    act(() => field().blur())
    await waitFor(() => expect(lines()).toBe('2'))
    expect(field().style.height).toBe('')
  })

  it('waits for the click that takes the focus to be over, so what lies under it does not move meanwhile', async () => {
    render(
      <>
        <Field label='Beskrivelse'>
          <GrowingTextarea lines={6} />
        </Field>
        <button>Lagre</button>
      </>
    )
    act(() => field().focus())
    fireEvent.pointerDown(screen.getByText('Lagre'))
    act(() => screen.getByText('Lagre').focus())
    await settle()
    expect(lines()).toBe('6')
    fireEvent.pointerUp(screen.getByText('Lagre'))
    await waitFor(() => expect(lines()).toBe('2'))
  })

  it('takes the focus when its corner is dragged while it is not in use, so the height goes again', async () => {
    render(
      <Field label='Beskrivelse'>
        <GrowingTextarea lines={6} />
      </Field>
    )
    fireEvent.pointerDown(field())
    fireEvent.pointerUp(document.body)
    expect(field()).not.toHaveFocus()
    fireEvent.pointerDown(field())
    field().style.height = '300px'
    fireEvent.pointerUp(document.body)
    expect(field()).toHaveFocus()
    expect(field().style.height).toBe('300px')
    act(() => field().blur())
    await waitFor(() => expect(field().style.height).toBe(''))
  })

  describe('gliding between its heights', () => {
    const { matchMedia } = window
    const textarea = HTMLTextAreaElement.prototype
    const animate = jest.fn((_keyframes: Keyframe[], _options: KeyframeAnimationOptions) => ({
      cancel: jest.fn()
    }))

    // jsdom neither lays anything out nor animates: 20 px a line and 12 around them, as in the
    // browser, or the height the user dragged the corner to.
    beforeEach(() => {
      animate.mockClear()
      Object.assign(textarea, { animate })
      Object.defineProperty(textarea, 'offsetHeight', {
        configurable: true,
        get: () => parseInt(field().style.height, 10) || Number(lines()) * 20 + 12
      })
    })

    afterEach(() => {
      window.matchMedia = matchMedia
      delete (textarea as Partial<HTMLTextAreaElement>).animate
      delete (textarea as { offsetHeight?: number }).offsetHeight
    })

    /** The heights the field has moved between, one pair for each time. */
    const moves = () => animate.mock.calls.map(([frames]) => frames.map(({ height }) => height))

    it('glides open, and back from the height the corner was dragged to', async () => {
      render(
        <Field label='Beskrivelse'>
          <GrowingTextarea lines={6} />
        </Field>
      )
      expect(moves()).toEqual([])
      act(() => field().focus())
      expect(moves()).toEqual([['52px', '132px']])
      field().style.height = '300px'
      act(() => field().blur())
      await waitFor(() => expect(moves()).toHaveLength(2))
      expect(moves()[1]).toEqual(['300px', '52px'])
    })

    it('goes straight there for a user who has turned animations off', () => {
      window.matchMedia = (query) => ({
        ...matchMedia(query),
        matches: query === '(prefers-reduced-motion: reduce)'
      })
      render(
        <Field label='Beskrivelse'>
          <GrowingTextarea lines={6} />
        </Field>
      )
      act(() => field().focus())
      expect(lines()).toBe('6')
      expect(moves()).toEqual([])
    })
  })

  it('stays open when the focus comes back at once, as when its label is clicked', async () => {
    render(
      <Field label='Beskrivelse'>
        <GrowingTextarea lines={6} />
      </Field>
    )
    act(() => field().focus())
    act(() => {
      field().blur()
      field().focus()
    })
    await settle()
    expect(lines()).toBe('6')
  })

  it('opens to three lines when nobody says how many, and never to fewer than two', () => {
    const { rerender } = render(
      <Field label='Beskrivelse'>
        <GrowingTextarea />
      </Field>
    )
    fireEvent.focus(field())
    expect(lines()).toBe('3')
    rerender(
      <Field label='Beskrivelse'>
        <GrowingTextarea lines={1} />
      </Field>
    )
    expect(lines()).toBe('2')
  })

  it('shows characters of the same width when asked, for code', () => {
    const { rerender } = render(
      <Field label='Beskrivelse'>
        <GrowingTextarea />
      </Field>
    )
    expect(field()).not.toHaveClass('monospace')
    rerender(
      <Field label='Beskrivelse'>
        <GrowingTextarea monospace />
      </Field>
    )
    expect(field()).toHaveClass('textarea', 'monospace')
  })

  it("is Fluent's textarea otherwise: its label, its value, what is typed and its own focus handlers", async () => {
    const onChange = jest.fn()
    const onFocus = jest.fn()
    const onBlur = jest.fn()
    const { container } = render(
      <Field label='Beskrivelse' required>
        <GrowingTextarea
          value='Kort'
          placeholder='Angi verdi her'
          onChange={(_event, data) => onChange(data.value)}
          onFocus={onFocus}
          onBlur={onBlur}
        />
      </Field>
    )
    expect(field()).toHaveValue('Kort')
    expect(field()).toBeRequired()
    fireEvent.focus(field())
    expect(onFocus).toHaveBeenCalledTimes(1)
    fireEvent.blur(field())
    expect(onBlur).toHaveBeenCalledTimes(1)
    fireEvent.change(field(), { target: { value: 'Lengre tekst' } })
    expect(onChange).toHaveBeenCalledWith('Lengre tekst')
    expect(await axeComponent(container)).toHaveNoViolations()
  })
})
