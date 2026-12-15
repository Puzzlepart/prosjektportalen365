import { Page } from '@playwright/test'
import { withNetworkRetry } from './pp365'

/**
 * Loading a solution's local bundle onto a tenant page through SPFx's debug manifests, for the
 * tests under `tests/local/` (`E2E_LOCAL_BUNDLE=1`, with `npx heft start --nobrowser` serving the
 * solution on https://localhost:4321). The dev build must carry the component ids of the channel
 * the page uses, or the page never asks the dev server for a bundle.
 */
const manifests = process.env.DEBUG_MANIFESTS ?? 'https://localhost:4321/temp/build/manifests.js'

/**
 * `test.use` options for a local-bundle test: the dev certificate is self-signed, and recent
 * Chromium gates a public site's requests to localhost behind a local-network-access check that
 * automation denies by default.
 */
export const localBundleUse = {
  ignoreHTTPSErrors: true,
  launchOptions: {
    args: [
      '--ignore-certificate-errors',
      '--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights,PrivateNetworkAccessRespectPreflightResults'
    ]
  }
}

/**
 * Opens a page (its own query string and fragment kept) with the debug manifests and accepts
 * SharePoint's prompt about them.
 */
export async function openWithLocalBundle(page: Page, pagePath: string) {
  // The fragment goes last, or the debug parameters would be part of it.
  const hashAt = pagePath.indexOf('#')
  const address = hashAt < 0 ? pagePath : pagePath.slice(0, hashAt)
  const fragment = hashAt < 0 ? '' : pagePath.slice(hashAt)
  const separator = address.includes('?') ? '&' : '?'
  await withNetworkRetry(() =>
    page.goto(
      `${address}${separator}loadSPFX=true&debugManifestsFile=${encodeURIComponent(manifests)}${fragment}`
    )
  )
  const allow = page.getByRole('button', {
    name: /^load debug scripts$|^last inn feilsøkingsskript$/i
  })
  await allow.waitFor({ state: 'visible', timeout: 60_000 }).catch(() => undefined)
  if (await allow.isVisible().catch(() => false)) await allow.click()
}

/** The bundles the page loaded from the dev server; empty means the deployed build was measured. */
export function localBundles(page: Page) {
  // The dev server the manifests name, which `DEBUG_MANIFESTS` may move off port 4321.
  const dist = `${new URL(manifests).origin}/dist/`
  return page.evaluate(
    (prefix) =>
      performance
        .getEntriesByType('resource')
        .map((entry) => entry.name)
        .filter((name) => name.startsWith(prefix)),
    dist
  )
}
