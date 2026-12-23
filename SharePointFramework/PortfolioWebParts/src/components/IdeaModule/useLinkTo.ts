import { MouseEvent } from 'react'
import { useIdeaModuleContext } from './context'
import { isPlainClick } from './ideaLocation'
import { IIdeaModuleLocation } from './types'

/** A link to a location in the module: its address, and the click that shows it there. */
export interface IIdeaLink {
  /**
   * The location's address, so it can open in a new tab too.
   */
  href: string

  /**
   * Shows the location in the module on a plain click.
   */
  onClick: (event: MouseEvent<HTMLElement>) => void
}

/**
 * Gives a location's link: its address, and a plain click that shows it in the module without
 * loading the page again.
 */
export function useLinkTo(): (target: IIdeaModuleLocation) => IIdeaLink {
  const { hrefFor, navigate } = useIdeaModuleContext()
  return (target) => ({
    href: hrefFor(target),
    onClick: (event) => {
      if (!isPlainClick(event)) return
      event.preventDefault()
      navigate(target)
    }
  })
}
