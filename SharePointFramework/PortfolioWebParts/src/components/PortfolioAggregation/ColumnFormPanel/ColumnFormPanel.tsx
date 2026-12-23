import { ColumnFormPanel as SharedColumnFormPanel } from 'pp365-shared-library'
import React, { FC } from 'react'
import { useColumnFormPanel } from './useColumnFormPanel'

/**
 * The aggregated overview's column panel: the lists' shared one, on «Prosjektinnholdskolonner».
 */
export const ColumnFormPanel: FC = () => {
  const panelProps = useColumnFormPanel()
  return <SharedColumnFormPanel {...panelProps} />
}
