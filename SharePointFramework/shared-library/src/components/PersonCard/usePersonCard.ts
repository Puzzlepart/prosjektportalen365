import { PopoverProps, PositioningVirtualElement, useId } from '@fluentui/react-components'
import { useEffect, useMemo, useState } from 'react'
import { useFocusContentProps } from '../../util/useFocusContentOnOpen'
import { useMenuTriggerTooltip } from '../../util/useMenuTriggerTooltip'
import { fetchPersonProfile, toEmail } from './personProfile'
import { IPersonCardProps, IPersonProfile } from './types'

/**
 * The card's profile and its manager's, as far as they have come.
 */
export interface IPersonCardState {
  loading: boolean
  profile?: IPersonProfile
  manager?: IPersonProfile
  failed?: boolean
}

/**
 * Component logic hook for `PersonCard`: the open state, the profile fetched as the card opens and
 * not before, and the addresses of the card's actions. The profile is fetched once: an open card's
 * profile is kept while the cell is there, and the fetch itself for the page's life.
 *
 * @param props The card's props
 */
export function usePersonCard(props: IPersonCardProps) {
  const [open, setOpen] = useState(false)
  const [state, setState] = useState<IPersonCardState>({ loading: false })
  const [trigger, setTrigger] = useState<HTMLElement | null>(null)
  const nameId = useId('person-card-name')
  const focusContent = useFocusContentProps()
  const tooltipVisibility = useMenuTriggerTooltip(open)
  const login = props.person.email

  useEffect(() => {
    if (!open || !login || state.profile) return undefined
    let current = true
    setState({ loading: true })
    fetchPersonProfile(login)
      .then(async (profile) => {
        const manager = profile?.managerAccount
          ? await fetchPersonProfile(profile.managerAccount).catch(() => undefined)
          : undefined
        if (current) setState({ loading: false, profile, manager, failed: !profile })
      })
      .catch(() => {
        if (current) setState({ loading: false, failed: true })
      })
    return () => {
      current = false
    }
  }, [open, login])

  // The tooltip is placed against a stand-in for the button with no clipping of its own: placed
  // against the button in a cell that clips its content, Fluent hid it as escaped.
  const tooltipTarget = useMemo<PositioningVirtualElement | undefined>(
    () => (trigger ? { getBoundingClientRect: () => trigger.getBoundingClientRect() } : undefined),
    [trigger]
  )

  const onOpenChange: PopoverProps['onOpenChange'] = (_event, data) => setOpen(data.open)
  const email = state.profile?.email ?? toEmail(login ?? '')
  const phone = state.profile?.mobilePhone ?? state.profile?.workPhone
  return {
    open,
    onOpenChange,
    state,
    nameId,
    focusContent,
    tooltipVisibility,
    tooltipTarget,
    setTrigger,
    displayName: state.profile?.displayName || props.person.name,
    email,
    mailHref: email && `mailto:${email}`,
    chatHref: email && `https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(email)}`,
    callHref: phone && `tel:${phone.replace(/[^\d+]/g, '')}`
  } as const
}
