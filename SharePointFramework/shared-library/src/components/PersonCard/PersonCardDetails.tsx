import {
  Avatar,
  Button,
  Link,
  Skeleton,
  SkeletonItem,
  Text,
  Tooltip
} from '@fluentui/react-components'
import {
  BuildingRegular,
  CallFilled,
  CallRegular,
  ChatFilled,
  ChatRegular,
  MailFilled,
  MailRegular,
  OpenRegular,
  PhoneRegular,
  bundleIcon
} from '@fluentui/react-icons'
import strings from 'SharedLibraryStrings'
import React, { FC, ReactNode } from 'react'
import { getUserPhoto } from '../../util/getUserPhoto'
import { format } from '../../util/format'
import styles from './PersonCard.module.scss'
import { usePersonCard } from './usePersonCard'

const MailIcon = bundleIcon(MailFilled, MailRegular)
const ChatIcon = bundleIcon(ChatFilled, ChatRegular)
const CallIcon = bundleIcon(CallFilled, CallRegular)

/**
 * One way to reach the person: what it is, for a screen reader, its icon, and its value.
 */
interface IContactRow {
  key: string
  label: string
  icon: ReactNode
  value: ReactNode
}

/**
 * A telephone link's address: the number's digits and its plus.
 */
const tel = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`

/**
 * What the card shows: the person's picture, name, title and department, a mail, a chat in Teams
 * and a call, how to reach them, who they report to, and their profile in Microsoft 365. The name
 * names the card; the rest comes as the profile does, with placeholders meanwhile.
 */
export const PersonCardDetails: FC<ReturnType<typeof usePersonCard>> = (card) => {
  const { state, displayName, email } = card
  const profile = state.profile
  const rows: Array<IContactRow | false | '' | undefined> = [
    email && {
      key: 'email',
      label: strings.PersonCardEmailLabel,
      icon: <MailRegular />,
      value: <Link href={card.mailHref}>{email}</Link>
    },
    profile?.mobilePhone && {
      key: 'mobile',
      label: strings.PersonCardMobilePhoneLabel,
      icon: <PhoneRegular />,
      value: <Link href={tel(profile.mobilePhone)}>{profile.mobilePhone}</Link>
    },
    profile?.workPhone && {
      key: 'work',
      label: strings.PersonCardWorkPhoneLabel,
      icon: <PhoneRegular />,
      value: <Link href={tel(profile.workPhone)}>{profile.workPhone}</Link>
    },
    profile?.office && {
      key: 'office',
      label: strings.PersonCardOfficeLabel,
      icon: <BuildingRegular />,
      value: profile.office
    }
  ]
  const contact = rows.filter((row): row is IContactRow => !!row)

  return (
    <div className={styles.details} aria-busy={state.loading}>
      <div className={styles.header}>
        <Avatar
          name={displayName}
          image={email ? { src: getUserPhoto(email, 'L') } : undefined}
          size={64}
          color='colorful'
          // The name is beside it: read once, not twice (WCAG 1.1.1).
          aria-hidden
        />
        <div className={styles.identity}>
          <h2 id={card.nameId} className={styles.name}>
            {displayName}
          </h2>
          {state.loading ? (
            <Skeleton aria-label={strings.PersonCardLoadingLabel}>
              <SkeletonItem size={12} className={styles.placeholder} />
              <SkeletonItem size={12} className={styles.placeholder} />
            </Skeleton>
          ) : (
            <>
              {profile?.jobTitle && <Text className={styles.secondary}>{profile.jobTitle}</Text>}
              {profile?.department && (
                <Text className={styles.secondary}>{profile.department}</Text>
              )}
            </>
          )}
        </div>
      </div>
      {email && (
        // As the project card's buttons: icons on a grey ground, filled under the pointer, each
        // named by its tooltip, which a screen reader reads as the name too.
        <div className={styles.actions}>
          <Tooltip
            content={format(strings.PersonCardMailButtonLabel, displayName)}
            relationship='label'
            withArrow
          >
            <Button
              as='a'
              href={card.mailHref}
              appearance='subtle'
              icon={<MailIcon />}
              className={styles.action}
            />
          </Tooltip>
          <Tooltip
            content={format(strings.PersonCardChatButtonLabel, displayName)}
            relationship='label'
            withArrow
          >
            <Button
              as='a'
              href={card.chatHref}
              target='_blank'
              rel='noopener noreferrer'
              appearance='subtle'
              icon={<ChatIcon />}
              className={styles.action}
            />
          </Tooltip>
          {card.callHref && (
            <Tooltip
              content={format(strings.PersonCardCallButtonLabel, displayName)}
              relationship='label'
              withArrow
            >
              <Button
                as='a'
                href={card.callHref}
                appearance='subtle'
                icon={<CallIcon />}
                className={styles.action}
              />
            </Tooltip>
          )}
        </div>
      )}
      {contact.length > 0 && (
        <section className={styles.section}>
          <h3 className={styles.sectionHeading}>{strings.PersonCardContactHeading}</h3>
          <dl className={styles.contact}>
            {contact.map((row) => (
              <div key={row.key} className={styles.contactRow}>
                <dt>
                  <span className={styles.contactIcon} aria-hidden>
                    {row.icon}
                  </span>
                  <span className={styles.visuallyHidden}>{row.label}</span>
                </dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {state.manager && (
        <section className={styles.section}>
          <h3 className={styles.sectionHeading}>{strings.PersonCardManagerHeading}</h3>
          <div className={styles.manager}>
            <Avatar
              name={state.manager.displayName}
              image={
                state.manager.email ? { src: getUserPhoto(state.manager.email, 'S') } : undefined
              }
              size={32}
              color='colorful'
              aria-hidden
            />
            <div className={styles.identity}>
              <Text>{state.manager.displayName}</Text>
              {state.manager.jobTitle && (
                <Text className={styles.secondary}>{state.manager.jobTitle}</Text>
              )}
            </div>
          </div>
        </section>
      )}
      {state.failed && (
        <Text className={styles.secondary}>
          {format(strings.PersonCardNotFoundText, displayName)}
        </Text>
      )}
      {profile?.profileUrl && (
        <Link
          href={profile.profileUrl}
          target='_blank'
          rel='noopener noreferrer'
          className={styles.profileLink}
        >
          {strings.PersonCardProfileLinkText}
          <OpenRegular aria-hidden />
        </Link>
      )}
    </div>
  )
}
