import { baseURL } from '../../playwright.config'
import {
  cleanUpIdeaFlow,
  findIdeaList,
  IDEA_MODULE_PAGES,
  IIdeaProcess,
  ideaProcess,
  takeAnIdeaThroughTheFlow
} from '../fixtures/idea-module'
import { localBundleUse, localBundles, openWithLocalBundle } from '../fixtures/local-bundle'
import { expect, test } from '../fixtures/pp365'

/**
 * The idea flow of `tests/flows/idea-module.spec.ts` with the local PortfolioWebParts bundle, on a
 * hub with the templates of 1.16 (`E2E_BASE_URL`), before they reach the shared test hub (D49).
 * Twice: in a process the hub has on its idea list, and in one the flow adds, as on the shared
 * test hub, whose «Standard» names the old lists.
 */
const hub = baseURL.replace(/\/+$/, '')

test.use(localBundleUse)

for (const own of [false, true]) {
  test(`local: the idea flow, in ${own ? 'a process the flow adds' : "the hub's process"}`, async ({
    page,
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
      process = await ideaProcess(page, hub, listTitle!, own)
      expect(process.isOwn, 'the process the flow uses').toBe(own)
      await openWithLocalBundle(
        page,
        `${await resolvePage(hub, IDEA_MODULE_PAGES)}#process=${process.id}`
      )
      await takeAnIdeaThroughTheFlow(page, process)
      expect(
        (await localBundles(page)).some((url) => url.includes('/dist/idea-module-web-part')),
        'the page loaded the idea module from the local bundle'
      ).toBe(true)
    } finally {
      await cleanUpIdeaFlow(page, hub, listTitle!, process)
    }
  })
}
