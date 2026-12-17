import { ReactNode } from 'react'

/**
 * A person as a list shows them, and what their profile is fetched by.
 */
export interface IPersonCardPerson {
  /**
   * The name the list shows.
   */
  name: string

  /**
   * The person's e-mail address or login name (a claims login), which the profile is fetched by.
   * Without it there is nothing to fetch, and no card.
   */
  email?: string
}

/**
 * What the card shows of a person, from SharePoint's user profile service: the profile every user
 * of the tenant may read, as SharePoint's own people cards show it.
 */
export interface IPersonProfile {
  displayName?: string
  email?: string
  jobTitle?: string
  department?: string
  workPhone?: string
  mobilePhone?: string
  office?: string

  /**
   * The person's profile page in Microsoft 365.
   */
  profileUrl?: string

  /**
   * The manager's login name, whose profile the card fetches for «Rapporterer til».
   */
  managerAccount?: string
}

/**
 * A person a list shows, as a button that opens a card about them.
 */
export interface IPersonCardProps {
  /**
   * The person.
   */
  person: IPersonCardPerson

  /**
   * What opens the card: the picture and the name the list shows. Without an e-mail address or a
   * login it is shown as it is.
   */
  children: ReactNode

  /**
   * The person's name as a tooltip, for a trigger that does not show the name (initials in a cell
   * of several people). The tooltip names the button.
   */
  tooltip?: string

  /**
   * Class for the button that opens the card.
   */
  className?: string
}
