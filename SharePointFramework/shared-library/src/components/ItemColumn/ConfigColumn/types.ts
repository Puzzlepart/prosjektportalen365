import { ProjectColumnConfigDictionaryItem } from '../../../models/ProjectColumnConfig'
import { IRenderItemColumnProps } from '../types'

/** Cell value and its matching project-column display configuration. */
export interface IConfigColumnProps
  extends Omit<IRenderItemColumnProps, 'color'>, ProjectColumnConfigDictionaryItem {}
