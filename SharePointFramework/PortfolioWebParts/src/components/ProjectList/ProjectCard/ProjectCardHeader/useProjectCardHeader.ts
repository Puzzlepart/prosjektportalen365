import { HTMLProps, useContext, useState } from 'react'
import useImageColor from 'use-image-color'
import { ProjectCardContext } from '../context'
import styles from './ProjectCardHeader.module.scss'

/** Derive logo visibility, image colors and layout for a project-card header. */
export function useProjectCardHeader() {
  const context = useContext(ProjectCardContext)
  const [showCustomImage, setShowCustomImage] = useState(false)

  const imageUrl = `${context.project?.url || ''}/_api/siteiconmanager/getsitelogo?type='1'`
  const usesImageColors = !!(context.useDynamicColors && context.project && !context.project.logo)
  // A hook runs on every render, so turning dynamic colours on or a project arriving does not
  // change the number of hooks; with an empty source it loads nothing.
  const imageColors = useImageColor(usesImageColors ? imageUrl : '', {
    cors: true,
    colors: 2,
    windowSize: 5
  })
  const imageColorData =
    context.useDynamicColors && context.project ? context.project.logo || imageColors : null

  const colors =
    context.useDynamicColors && context.showProjectLogo
      ? (imageColorData?.colors ?? ['transparent', 'transparent'])
      : ['transparent', 'transparent']

  const headerProps: HTMLProps<HTMLDivElement> = {
    className: context.useDynamicColors ? styles.dynamicHeader : styles.header,
    style: {
      color:
        context.useDynamicColors && context.showProjectLogo
          ? colors && colors[1]
          : 'var(--colorNeutralForeground1)',
      position: context.showProjectLogo ? 'absolute' : 'relative',
      padding: context.showProjectLogo ? '0 12px' : '12px',
      paddingBottom: context.showProjectLogo ? '12px' : '16px',
      // The card's width less the padding at the sides, and the phase badge's room beside it.
      width: context.showProjectLogo
        ? 'calc(var(--pp-project-card-width, 240px) - 24px)'
        : context.shouldDisplay('ProjectPhase')
          ? 'calc(var(--pp-project-card-width, 240px) - 62px)'
          : 'calc(var(--pp-project-card-width, 240px) - 24px)'
    }
  }

  return { showCustomImage, setShowCustomImage, colors, headerProps }
}
