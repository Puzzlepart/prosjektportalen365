import React, { FC } from 'react'
import { UserMessage } from '../UserMessage'
import { IShieldedProjectUnresolvedMessageProps } from './types'
import { useShieldedProjectUnresolvedMessage } from './useShieldedProjectUnresolvedMessage'

/**
 * Tells that it could not be determined whether the project is shielded, so that its data is
 * neither shown nor saved, or, with `readOnly`, that nothing can be changed until it is. The status
 * page, the project information and the phase selector show it in that state. It brings its
 * providers with `UserMessage`.
 */
export const ShieldedProjectUnresolvedMessage: FC<IShieldedProjectUnresolvedMessageProps> = (
  props
) => {
  const { title, text } = useShieldedProjectUnresolvedMessage(props)
  return <UserMessage title={title} text={text} intent='warning' className={props.className} />
}
