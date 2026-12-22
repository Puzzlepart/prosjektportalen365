import { ContentConfigType } from 'pp365-shared-library'
import resource from 'SharedResources'
import { contentConfigText, contentTypeName } from './contentConfigText'

/**
 * The column «Innholdstype» names a configuration's content type as the hub's list does.
 */
describe('contentConfigText', () => {
  it('names the list content, Planner task and timeline element content types', () => {
    expect(contentTypeName({ type: ContentConfigType.List } as any)).toBe(
      resource.ContentTypes_ListContent_Name
    )
    expect(contentTypeName({ type: ContentConfigType.Planner } as any)).toBe(
      resource.ContentTypes_PlannerTasks_Name
    )
    expect(contentTypeName({ type: ContentConfigType.Timeline } as any)).toBe(
      resource.ContentTypes_TimelineElements_Name
    )
  })

  it('reads the content type column as the name, another column as its field', () => {
    const item = { type: ContentConfigType.Planner, text: 'Aktiviteter' } as any
    expect(contentConfigText(item, { key: 'c', fieldName: 'contentType' } as any)).toBe(
      resource.ContentTypes_PlannerTasks_Name
    )
    expect(contentConfigText(item, { key: 't', fieldName: 'text' } as any)).toBe('Aktiviteter')
  })
})
