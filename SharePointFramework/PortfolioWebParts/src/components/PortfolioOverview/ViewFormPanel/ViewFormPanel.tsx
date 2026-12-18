import { ViewFormPanel as SharedViewFormPanel } from 'pp365-shared-library'
import React, { FC } from 'react'
import { useViewFormPanel } from './useViewFormPanel'

/** The portfolio overview's view panel: the lists' shared one, on «Porteføljevisninger». */
export const ViewFormPanel: FC = () => {
  const panelProps = useViewFormPanel()
  return panelProps ? <SharedViewFormPanel {...panelProps} /> : null
}

export * from './useViewFormPanel'
