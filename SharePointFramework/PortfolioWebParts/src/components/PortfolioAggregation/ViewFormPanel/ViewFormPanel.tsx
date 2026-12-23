import { ViewFormPanel as SharedViewFormPanel } from 'pp365-shared-library'
import React, { FC } from 'react'
import { useViewFormPanel } from './useViewFormPanel'

/** The aggregated overview's view panel: the lists' shared one, on «Datakilder». */
export const ViewFormPanel: FC = () => {
  const panelProps = useViewFormPanel()
  return <SharedViewFormPanel {...panelProps} />
}
