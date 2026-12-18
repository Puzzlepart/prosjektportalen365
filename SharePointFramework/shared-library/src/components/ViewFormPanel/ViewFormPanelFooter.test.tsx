import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as React from 'react'
import strings from 'SharedLibraryStrings'
import { ViewFormPanelFooter } from './ViewFormPanelFooter'

/**
 * The view panel's footer: save for a complete form, and save within the keyboard's reach while
 * the form is not, saying what it needs.
 */
describe('ViewFormPanelFooter', () => {
  it('saves a complete form', async () => {
    const onSave = jest.fn().mockResolvedValue(undefined)
    render(<ViewFormPanelFooter onSave={onSave} onCancel={jest.fn()} />)
    await userEvent.click(screen.getByRole('button', { name: strings.ViewFormSaveButtonLabel }))
    expect(onSave).toHaveBeenCalledTimes(1)
  })

  it('lets the keyboard reach save while the form is incomplete, and says what it needs (WCAG 2.1.1, 3.3.2)', () => {
    render(<ViewFormPanelFooter onCancel={jest.fn()} />)
    const save = screen.getByRole('button', { name: strings.ViewFormSaveButtonLabel })
    expect(save).not.toBeDisabled()
    expect(save).toHaveAttribute('aria-disabled', 'true')
    expect(save).toHaveAccessibleDescription(strings.ViewFormSaveDisabledReason)
  })
})
