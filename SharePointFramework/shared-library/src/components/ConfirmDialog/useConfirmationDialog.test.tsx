import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import * as React from 'react'
import { ConfirmDialogResponseValue, IConfirmDialogProps, useConfirmationDialog } from '.'

const DELETE: IConfirmDialogProps = {
  title: 'Slette visningen?',
  subText: 'Visningen kan ikke gjenopprettes.',
  responses: [
    ['Slett', true, true],
    ['Avbryt', false]
  ]
}

/** Renders the dialog and opens it with `props`; `answer` resolves with the response. */
function openDialog(props: IConfirmDialogProps) {
  let answer: Promise<ConfirmDialogResponseValue>
  const Host: React.FC = () => {
    const [dialog, getResponse] = useConfirmationDialog()
    return (
      <>
        <button onClick={() => (answer = getResponse(props))}>Åpne</button>
        {dialog}
      </>
    )
  }
  render(<Host />)
  fireEvent.click(screen.getByText('Åpne'))
  return () => answer
}

afterEach(async () => {
  cleanup()
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
})

describe('useConfirmationDialog', () => {
  it('asks with its title, text and extra content, and answers with the response picked', async () => {
    const answer = openDialog({ ...DELETE, children: <p>Den brukes av tre personer.</p> })
    expect(screen.getByText('Slette visningen?')).toBeInTheDocument()
    expect(screen.getByText('Visningen kan ikke gjenopprettes.')).toBeInTheDocument()
    expect(screen.getByText('Den brukes av tre personer.')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Slett'))
    await expect(answer()).resolves.toBe(true)
    await waitFor(() => expect(screen.queryByText('Slette visningen?')).toBeNull())
  })

  it('answers with the value of any response', async () => {
    const answer = openDialog(DELETE)
    fireEvent.click(screen.getByText('Avbryt'))
    await expect(answer()).resolves.toBe(false)
  })

  it('opens with the focus on the dialog, read from its title and question, not on an answer (Puzzlepart/prosjektportalen365-testing#132)', async () => {
    // On the first answer a screen reader read «Slett, button» first, and the question only by
    // reading backwards (VoiceOver); Enter as the dialog opened deleted the column (WCAG 3.3.4).
    const answer = openDialog(DELETE)
    const dialog = screen.getByRole('dialog')
    await waitFor(() => expect(dialog).toHaveFocus())
    expect(dialog).toHaveAccessibleName('Slette visningen?')
    expect(dialog).toHaveAccessibleDescription('Visningen kan ikke gjenopprettes.')
    // Out of the tab order, with the answers after it, where Tab goes next.
    expect(dialog).toHaveAttribute('tabindex', '-1')
    const [first] = within(dialog).getAllByRole('button')
    expect(first).toHaveTextContent('Slett')
    expect(dialog.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    fireEvent.keyDown(dialog, { key: 'Enter' })
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.keyDown(dialog, { key: 'Escape' })
    await expect(answer()).resolves.toBeUndefined()
  })

  it('takes Escape as no answer, not as the first response', async () => {
    const answer = openDialog(DELETE)
    fireEvent.keyDown(screen.getByText('Slette visningen?'), { key: 'Escape' })
    await expect(answer()).resolves.toBeUndefined()
  })

  it('is a dialog named by its title and described by its text, so both are read as it opens', async () => {
    openDialog({ ...DELETE, children: <p>Den brukes av tre personer.</p> })
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAccessibleName('Slette visningen?')
    expect(dialog).toHaveAccessibleDescription(
      /^Visningen kan ikke gjenopprettes\.\s*Den brukes av tre personer\.$/
    )
    expect(await axeComponent(document.body)).toHaveNoViolations()
  })
})

type GetResponse = (props: IConfirmDialogProps) => Promise<ConfirmDialogResponseValue>

/**
 * Opens the dialog from a button that has the focus, as a click on it gives it, with a field
 * beside it. `ask` asks with the hook's function, and may go on from the answer; `done` gives what
 * it ends with.
 */
function openFromButton(ask: (getResponse: GetResponse) => Promise<unknown>) {
  let asked: Promise<unknown>
  const Host: React.FC = () => {
    const [dialog, getResponse] = useConfirmationDialog()
    return (
      <>
        <button onClick={() => (asked = ask(getResponse))}>Slett visningen</button>
        <input aria-label='Navn' />
        {dialog}
      </>
    )
  }
  render(<Host />)
  const opener = screen.getByText('Slett visningen')
  opener.focus()
  fireEvent.click(opener)
  return { opener, done: () => asked }
}

/**
 * Fluent's dialog gives the focus back only after keyboard use: answered with the mouse, or by a
 * screen reader's click, it left the focus on the page, and a screen reader started again at the
 * top (the dynamic list's «Slett», 8.12.2026). The browser's own `confirm` gave it back.
 */
describe('useConfirmationDialog, as it closes (WCAG 2.4.3)', () => {
  it('gives the focus back to the control it was opened from, answered with the mouse', async () => {
    const { opener, done } = openFromButton((getResponse) => getResponse(DELETE))
    const dialog = screen.getByRole('dialog')
    await waitFor(() => expect(dialog).toHaveFocus())
    fireEvent.click(within(dialog).getByText('Avbryt'))
    await expect(done()).resolves.toBe(false)
    await waitFor(() => expect(opener).toHaveFocus())
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('gives the focus back after Escape', async () => {
    const { opener, done } = openFromButton((getResponse) => getResponse(DELETE))
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    await expect(done()).resolves.toBeUndefined()
    await waitFor(() => expect(opener).toHaveFocus())
  })

  it('leaves the focus where the caller put it after the answer', async () => {
    const { done } = openFromButton((getResponse) =>
      getResponse(DELETE).then(() => screen.getByRole('textbox', { name: 'Navn' }).focus())
    )
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Slett'))
    await done()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByRole('textbox', { name: 'Navn' })).toHaveFocus()
  })

  it('gives it back to where the first dialog was opened from, when a second opens from its answer', async () => {
    const { opener, done } = openFromButton((getResponse) =>
      getResponse(DELETE).then(() =>
        getResponse({
          title: 'Er du helt sikker?',
          responses: [
            ['Ja', true, true],
            ['Nei', false]
          ]
        })
      )
    )
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Slett'))
    fireEvent.click(await screen.findByText('Nei'))
    await expect(done()).resolves.toBe(false)
    await waitFor(() => expect(opener).toHaveFocus())
  })
})
