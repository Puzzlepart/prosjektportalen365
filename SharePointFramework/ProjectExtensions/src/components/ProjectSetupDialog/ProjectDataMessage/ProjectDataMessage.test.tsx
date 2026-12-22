import { AriaLiveAnnouncer } from '@fluentui/react-components'
import { render, screen, waitFor } from '@testing-library/react'
import { announced } from 'pp365-jest-config/lib/announce'
import { format } from 'pp365-shared-library'
import strings from 'ProjectExtensionsStrings'
import * as React from 'react'
import { ProjectDataMessage } from './ProjectDataMessage'

/**
 * The message that project data was found, which points at the tab that shows them. Where the
 * pointer goes is `pointerOffset`'s; jsdom lays nothing out, so here it is only there or not.
 */
describe('ProjectDataMessage', () => {
  it('tells that project data was found, and points at the tab without a screen reader hearing of the pointer', () => {
    const { container } = render(
      <>
        <ProjectDataMessage tabId='project-data-tab' />
        <div role='tablist'>
          <button role='tab'>Prosjekttillegg</button>
          <button role='tab' id='project-data-tab'>
            Prosjektdata
          </button>
        </div>
      </>
    )
    expect(screen.getByText(strings.ProjectDataFoundTitle)).toBeVisible()
    expect(screen.getByText(strings.ProjectDataFoundMessage)).toBeVisible()
    const pointer = container.querySelector('[data-pointer]')
    expect(pointer).toHaveAttribute('aria-hidden', 'true')
    expect(pointer).toHaveStyle({ left: '16px' })
  })

  it('warns of the values the setup leaves out with the template chosen, and points at the tab that names them', async () => {
    const { rerender } = render(
      <AriaLiveAnnouncer>
        <ProjectDataMessage tabId='project-data-tab' />
      </AriaLiveAnnouncer>
    )
    const text = format(strings.ProjectDataSomeUnusedMessage, 'Veiprosjekt')
    rerender(
      <AriaLiveAnnouncer>
        <ProjectDataMessage
          tabId='project-data-tab'
          unused={{ isAll: false, fieldNames: ['Nytteeier'], templateName: 'Veiprosjekt' }}
        />
      </AriaLiveAnnouncer>
    )
    expect(screen.getByText(text)).toBeVisible()
    expect(screen.queryByText(strings.ProjectDataFoundMessage)).toBeNull()
    // The template is chosen after the dialog opened: the change is told too (WCAG 4.1.3).
    await waitFor(() => expect(announced()).toContain('Veiprosjekt'))
  })

  it('says that the data are not used without a template', () => {
    render(
      <ProjectDataMessage
        tabId='project-data-tab'
        unused={{ isAll: true, fieldNames: [], templateName: 'Ingen mal' }}
      />
    )
    expect(screen.getByText(strings.ProjectDataNoTemplateMessage)).toBeVisible()
  })

  it('draws no pointer when the tab is not there to point at', () => {
    const { container } = render(<ProjectDataMessage tabId='no-such-tab' />)
    expect(screen.getByText(strings.ProjectDataFoundTitle)).toBeVisible()
    expect(container.querySelector('[data-pointer]')).toBeNull()
  })
})
