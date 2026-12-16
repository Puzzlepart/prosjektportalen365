import { useRestoreFocusTarget } from '@fluentui/react-components'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as React from 'react'
import strings from 'SharedLibraryStrings'
import { format } from '../../util/format'
import { ColumnFormPanelFooter, IColumnFormPanelFooterProps } from './ColumnFormPanelFooter'

/**
 * The column panel's footer, asserted through roles and Norwegian texts: save and cancel, delete
 * only for an existing column and after the list's question, and why a button cannot be used,
 * within the keyboard's reach.
 */
function renderFooter(props: Partial<IColumnFormPanelFooterProps> = {}) {
  const onSave = jest.fn().mockResolvedValue(undefined)
  const onCancel = jest.fn()
  const onDeleteColumn = jest.fn().mockResolvedValue(undefined)
  const user = userEvent.setup()
  render(
    <ColumnFormPanelFooter
      onSave={onSave}
      onCancel={onCancel}
      onDeleteColumn={onDeleteColumn}
      isEditing={false}
      isSaveDisabled={false}
      deleteConfirmation={{ title: 'Vil du slette?', subText: 'Kolonnen slettes fra listen.' }}
      {...props}
    />
  )
  return { onSave, onCancel, onDeleteColumn, user }
}

describe('ColumnFormPanelFooter', () => {
  it('shows save and cancel, and hides delete unless editing', () => {
    renderFooter()
    expect(screen.getByRole('button', { name: 'Lagre' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Avbryt' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Slett' })).toBeNull()
  })

  it('shows delete when editing', () => {
    renderFooter({ isEditing: true })
    expect(screen.getByRole('button', { name: 'Slett' })).toBeVisible()
  })

  it('gives the focus back to delete as its confirmation closes, not to the column header behind the panel (WCAG 2.4.3)', () => {
    let target: ReturnType<typeof useRestoreFocusTarget>
    /** Capture Fluent's expected focus-restoration attributes for comparison. */
    const Probe: React.FC = () => {
      target = useRestoreFocusTarget()
      return null
    }
    render(<Probe />)
    renderFooter({ isEditing: true })
    const [attribute, value] = Object.entries(target)[0]
    expect(screen.getByRole('button', { name: 'Slett' })).toHaveAttribute(attribute, value)
  })

  it('calls onSave when save is clicked', async () => {
    const { onSave, user } = renderFooter()
    await user.click(screen.getByRole('button', { name: 'Lagre' }))
    expect(onSave).toHaveBeenCalledTimes(1)
  })

  it('keeps save from saving while the form is incomplete, and lets the keyboard reach why (WCAG 2.1.1, 3.3.2)', async () => {
    // A disabled button is skipped by the keyboard, and what it needed was nowhere.
    const { onSave, user } = renderFooter({ isSaveDisabled: true })
    const save = screen.getByRole('button', { name: 'Lagre' })
    expect(save).toHaveAttribute('aria-disabled', 'true')
    expect(save).toHaveAccessibleDescription(strings.ColumnFormSaveDisabledReason)
    await user.click(save)
    expect(onSave).not.toHaveBeenCalled()
  })

  it('names what else keeps save from saving when the form gives a reason (WCAG 3.3.1)', () => {
    const reason = format(strings.ColumnFormSearchPropertyInUseMessage, 'Prosjektnummer')
    renderFooter({ isSaveDisabled: true, saveDisabledReason: reason })
    expect(screen.getByRole('button', { name: 'Lagre' })).toHaveAccessibleDescription(reason)
  })

  it('keeps a column that cannot be deleted from being deleted, and lets the keyboard reach why (WCAG 2.1.1, 3.3.2)', () => {
    renderFooter({
      isEditing: true,
      isDeleteDisabled: true,
      deleteDisabledReason: strings.ColumnFormTitleColumnDeleteDisabledReason
    })
    const remove = screen.getByRole('button', { name: 'Slett' })
    expect(remove).toHaveAttribute('aria-disabled', 'true')
    expect(remove).toHaveAccessibleDescription(strings.ColumnFormTitleColumnDeleteDisabledReason)
  })

  it('cancels without saving', async () => {
    const { onCancel, onSave, user } = renderFooter()
    await user.click(screen.getByRole('button', { name: 'Avbryt' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onSave).not.toHaveBeenCalled()
  })

  it("asks the list's question before deleting, and deletes when confirmed", async () => {
    const { onDeleteColumn, user } = renderFooter({ isEditing: true })
    await user.click(screen.getByRole('button', { name: 'Slett' }))
    // The question is the gate: the column must not be deleted on the first click alone.
    expect(await screen.findByText('Vil du slette?')).toBeVisible()
    expect(onDeleteColumn).not.toHaveBeenCalled()
    // Scoped to the dialog, because the footer's own delete button carries the same label.
    const dialog = within(screen.getByRole('dialog'))
    await user.click(dialog.getByRole('button', { name: 'Slett' }))
    await waitFor(() => expect(onDeleteColumn).toHaveBeenCalledTimes(1))
  })

  it('does not delete when the question is answered no', async () => {
    const { onDeleteColumn, user } = renderFooter({ isEditing: true })
    await user.click(screen.getByRole('button', { name: 'Slett' }))
    expect(await screen.findByText('Vil du slette?')).toBeVisible()
    const dialog = within(screen.getByRole('dialog'))
    await user.click(dialog.getByRole('button', { name: 'Avbryt' }))
    await waitFor(() => expect(screen.queryByText('Vil du slette?')).toBeNull())
    expect(onDeleteColumn).not.toHaveBeenCalled()
  })
})
