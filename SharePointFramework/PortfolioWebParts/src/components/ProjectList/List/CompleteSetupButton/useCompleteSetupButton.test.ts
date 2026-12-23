import { act, renderHook } from '@testing-library/react'
import { useCompleteSetupButton } from './useCompleteSetupButton'

/**
 * The list view's «Fullfør oppsett»: its name and link are tested with the list (`List.test.tsx`);
 * here, that its tooltip is placed against a stand-in for the button, as the cell clips the button.
 */
describe('useCompleteSetupButton', () => {
  it('gives the tooltip a stand-in for the button once the button is there', () => {
    const { result } = renderHook(() => useCompleteSetupButton())
    expect(result.current.tooltipTarget).toBeUndefined()
    const button = document.createElement('a')
    button.getBoundingClientRect = () => ({ left: 10, top: 20, width: 32, height: 32 }) as DOMRect
    act(() => result.current.setButton(button))
    expect(result.current.tooltipTarget.getBoundingClientRect()).toMatchObject({
      left: 10,
      top: 20
    })
  })
})
