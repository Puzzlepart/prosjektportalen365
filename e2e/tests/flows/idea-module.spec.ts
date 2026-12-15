import { baseURL } from '../../playwright.config'
import {
  cleanUpIdeaFlow,
  findIdeaList,
  IDEA_MODULE_PAGES,
  IIdeaProcess,
  ideaProcess,
  takeAnIdeaThroughTheFlow
} from '../fixtures/idea-module'
import { test } from '../fixtures/pp365'

/**
 * A write flow on the hub: an idea is registered in the idea module and taken through
 * recommendation, scoring, decision and project data, in a process that names the idea list (one
 * the flow adds where the hub has none, D48). What the flow made, and what an interrupted run
 * left, is deleted before and after. Skips where the hub has no idea list (the templates of 1.16
 * not applied) and where the test user is no processor.
 */
const hub = baseURL.replace(/\/+$/, '')

test.describe('the idea flow', () => {
  test('an idea is registered, recommended, scored, decided and given project data in the module', async ({
    page,
    openPage,
    resolvePage
  }) => {
    test.setTimeout(300_000)
    const listTitle = await findIdeaList(page, hub)
    test.skip(
      !listTitle,
      'the hub has no idea list («Ideer»): the templates of 1.16 are not applied'
    )
    await cleanUpIdeaFlow(page, hub, listTitle!)
    let process: IIdeaProcess | undefined
    try {
      process = await ideaProcess(page, hub, listTitle!)
      const pagePath = await resolvePage(hub, IDEA_MODULE_PAGES)
      await openPage(`${pagePath}#process=${process.id}`)
      await takeAnIdeaThroughTheFlow(page, process)
    } finally {
      await cleanUpIdeaFlow(page, hub, listTitle!, process)
    }
  })
})
