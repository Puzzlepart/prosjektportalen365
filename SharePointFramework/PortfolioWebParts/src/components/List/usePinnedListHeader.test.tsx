import { render, screen } from '@testing-library/react'
import React, { FC } from 'react'
import { usePinnedListHeader } from './usePinnedListHeader'

const PinnedList: FC = () => {
  const { commandBarRef, pinnedHeaderStyle } = usePinnedListHeader()
  return (
    <div data-testid='list' style={pinnedHeaderStyle}>
      <div ref={commandBarRef}>Kommandolinje</div>
    </div>
  )
}

describe('usePinnedListHeader', () => {
  afterEach(() => jest.restoreAllMocks())

  it('gives the list the height of its command bar, to pin the column headers under', () => {
    jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ height: 72 } as DOMRect)
    render(<PinnedList />)
    expect(screen.getByTestId('list').style.getPropertyValue('--pp-list-sticky-top')).toBe('72px')
  })
})
