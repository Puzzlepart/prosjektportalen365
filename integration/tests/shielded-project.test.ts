import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { before, describe, it } from 'node:test'
import type { PortalDataService } from 'pp365-shared-library/lib/services/PortalDataService/index.js'
import { env, skipReason } from '../src/env.ts'
import { library, portalDataService, projectDataService } from '../src/library.ts'
import type { ISite } from '../src/sites.ts'
import { connect } from '../src/sites.ts'

const require = createRequire(import.meta.url)
const resources = require('SharedResources') as Record<string, string>

/** The report series the test writes in, apart from the project's own reports. */
const SCOPE_KEY = 'ITEST'

/**
 * The content type of a project's properties item: of the hub's entries, and of a shielded
 * project's item on its own site, by which the portfolio finds it in search.
 */
const PROJECT_CONTENT_TYPE_ID = '0x0100805E9E4FEAAB4F0EABAB2600D30DB70C'

/** The lists a shielded project keeps its data in on its own site, as the setup makes them. */
const PROJECT_DATA_LISTS = [
  'Lists_ProjectProperties_Title',
  'Lists_ProjectStatus_Title',
  'Lists_ProjectStatusAttachments_Title',
  'Lists_ArchiveLog_Title'
]

/** The two the portfolio finds by search, which leaves hidden lists out. */
const SEARCHED_LISTS = ['Lists_ProjectProperties_Title', 'Lists_ProjectStatus_Title']

/** `RoleType`: Reader. */
const READER = 2

/** How long search may take to index the project's properties item before a miss is a failure. */
const INDEXING_GRACE_HOURS = 24

/** The library's report series helpers. */
const scopes = () =>
  library<typeof import('pp365-shared-library/lib/util/statusReportScope.js')>(
    'util/statusReportScope.js'
  )

interface IRoleAssignment {
  PrincipalId: number
  RoleDefinitionBindings: Array<{ RoleTypeKind: number }>
}

/** The roles of role assignments, as `principal:role type` pairs, SharePoint's own limited access left out. */
const roles = (assignments: IRoleAssignment[]) =>
  assignments
    .flatMap(({ PrincipalId, RoleDefinitionBindings }) =>
      RoleDefinitionBindings.map((role) => `${PrincipalId}:${role.RoleTypeKind}`)
    )
    .filter((role) => !role.endsWith(':1'))
    .sort()

/**
 * The shielded project reserved for these tests (`INTEGRATION_SHIELDED_PROJECT_URL`), set up with
 * the extension «Skjerming»: its data lists on its own site with access of their own, nothing of it
 * in the hub's lists with data about every project, the data layer reading and writing its status
 * reports and their attachments there, and search finding its properties item as the portfolio
 * looks for shielded projects. Writes a status report in a series of its own (`<site id>-ITEST`)
 * and deletes it, with its attachments; what an interrupted run left there is deleted first.
 */
describe(
  'the reserved shielded project',
  { skip: skipReason('hubUrl', 'shieldedProjectUrl') },
  () => {
    let hub: ISite
    let project: ISite
    let portal: PortalDataService
    let siteId: string
    let scopedSiteId: string
    let contentTypeId: string | undefined

    before(async () => {
      hub = await connect(env.hubUrl!)
      project = await connect(env.shieldedProjectUrl!)
      const { PortalDataService } = portalDataService()
      // Configured as the status page configures it: from the project's context, finding its hub.
      portal = await new PortalDataService().configure({ spfxContext: project.context })
      siteId = project.context.pageContext.site.id.toString()
      scopedSiteId = scopes().buildScopedSiteId(siteId, SCOPE_KEY)
      const { ProjectDataService } = projectDataService()
      const data = await new ProjectDataService({
        webUrl: project.url,
        siteId,
        spfxContext: project.context,
        propertiesListName: resources.Lists_ProjectProperties_Title,
        entityService: undefined as any
      }).getProjectInformationData()
      contentTypeId = data.templateParameters?.ProjectStatusContentTypeId
      for (const leftover of await seriesReports()) await deleteReport(leftover.id)
    })

    /** The reports of the test's series, fresh from where the project keeps them. */
    const seriesReports = () =>
      portal.getStatusReports({ filter: `GtSiteId eq '${scopedSiteId}'`, useCaching: false })

    /** The project's own list of a kind, on its site. */
    const projectList = (key: string) => project.sp.web.lists.getByTitle(resources[key])

    /** A report and its folder of attachments, on the project's site. */
    async function deleteReport(id: number) {
      await portal.deleteStatusReport(id)
      await projectList('Lists_ProjectStatusAttachments_Title')
        .rootFolder.folders.getByUrl(String(id))
        .delete()
        .catch(() => undefined)
    }

    /** The hub's items of a list that match the filter. */
    const hubItems = (key: string, filter: string) =>
      hub.sp.web.lists.getByTitle(resources[key]).items.filter(filter).select('Id').top(10)()

    it('is shielded: the data layer finds its list for status reports and keeps its data on its site', async () => {
      assert.equal(portal.shieldedProjectState, 'shielded')
      assert.equal(portal.isShieldedProject, true)
      const { Url } = await portal.getProjectDataWeb().select('Url')<{ Url: string }>()
      assert.equal(Url.toLowerCase(), project.url.toLowerCase())
    })

    it('has its data lists on its own site, each with access of its own: the site’s and the insight group’s', async () => {
      const webRoles = roles(
        (await project.sp.web.roleAssignments.expand(
          'RoleDefinitionBindings'
        )()) as unknown as IRoleAssignment[]
      )
      const insight = await project.sp.web.siteGroups
        .getByName(resources.Security_SiteGroup_PortfolioInsight_Title)
        .select('Id')<{ Id: number }>()
        .catch(() => undefined)
      assert.ok(
        insight,
        `the project site has no group «${resources.Security_SiteGroup_PortfolioInsight_Title}»: the setup gives it read access to the project data lists`
      )
      for (const key of PROJECT_DATA_LISTS) {
        const list = projectList(key)
        const { HasUniqueRoleAssignments, Hidden } = await list.select(
          'HasUniqueRoleAssignments',
          'Hidden'
        )<{ HasUniqueRoleAssignments: boolean; Hidden: boolean }>()
        assert.equal(HasUniqueRoleAssignments, true, `${resources[key]} inherits its access`)
        const listRoles = roles(
          (await list.roleAssignments.expand(
            'RoleDefinitionBindings'
          )()) as unknown as IRoleAssignment[]
        )
        // The site's own groups keep the access they have on the site ...
        for (const role of webRoles) {
          assert.ok(listRoles.includes(role), `${resources[key]} lacks the site's role ${role}`)
        }
        // ... and the insight group reads it.
        assert.ok(
          listRoles.includes(`${insight.Id}:${READER}`),
          `the insight group cannot read ${resources[key]}`
        )
        if (SEARCHED_LISTS.includes(key)) {
          assert.equal(Hidden, false, `${resources[key]} is hidden, so search leaves it out`)
        }
      }
    })

    it('has nothing in the hub’s lists with data about every project', async () => {
      assert.deepEqual(await hubItems('Lists_Projects_Title', `GtSiteId eq '${siteId}'`), [])
      assert.deepEqual(
        await hubItems('Lists_ProjectStatus_Title', `startswith(GtSiteId,'${siteId}')`),
        []
      )
      // The archive log names a project by its address, as the site gives it.
      const webUrl = project.context.pageContext.web.absoluteUrl
      assert.deepEqual(
        await hubItems('Lists_ArchiveLog_Title', `startswith(GtLogWebUrl,'${webUrl}')`),
        []
      )
    })

    it('has its properties on its own item, with its site, as the setup stores them', async () => {
      const [item] = await projectList('Lists_ProjectProperties_Title')
        .items.select('Id', 'GtSiteId', 'GtSiteUrl', 'ContentTypeId')
        .top(2)<Array<{ Id: number; GtSiteId: string; GtSiteUrl: string; ContentTypeId: string }>>()
      assert.ok(item, 'the project has no properties item')
      assert.equal(item.GtSiteId, siteId)
      assert.equal(item.GtSiteUrl?.toLowerCase(), project.url.toLowerCase())
      assert.ok(
        item.ContentTypeId.startsWith(PROJECT_CONTENT_TYPE_ID),
        `the properties item is of the content type ${item.ContentTypeId}, not the project's`
      )
    })

    it('writes, publishes and reads a status report with its attachments on its own site, and nothing on the hub', async () => {
      let reportId: number | undefined
      try {
        const draft = await portal.addStatusReport(
          {
            Title: `Integrasjonstest skjermet ${Date.now()}`,
            GtSiteId: scopedSiteId,
            GtModerationStatus: resources.Choice_GtModerationStatus_Draft
          },
          contentTypeId ?? ''
        )
        reportId = draft.id
        assert.ok(reportId > 0, 'the draft has no id')
        const sectionData = { integrasjonstest: 'skjermet' }
        await portal.publishStatusReport(
          draft,
          new Date().toISOString(),
          [
            {
              url: 'PersistedSectionDataJson.json',
              content: JSON.stringify(sectionData),
              shouldOverWrite: true
            }
          ],
          resources.Choice_GtModerationStatus_Published
        )
        // On the project's own list ...
        const stored = await projectList('Lists_ProjectStatus_Title')
          .items.getById(reportId)
          .select('GtSiteId', 'GtModerationStatus')<{
          GtSiteId: string
          GtModerationStatus: string
        }>()
        assert.equal(stored.GtSiteId, scopedSiteId)
        assert.equal(stored.GtModerationStatus, resources.Choice_GtModerationStatus_Published)
        // ... with its attachments in its folder in the project's library ...
        const files = await projectList('Lists_ProjectStatusAttachments_Title')
          .rootFolder.folders.getByUrl(String(reportId))
          .files.select('Name', 'ServerRelativeUrl')<
          Array<{ Name: string; ServerRelativeUrl: string }>
        >()
        assert.deepEqual(
          files.map((file) => file.Name),
          ['PersistedSectionDataJson.json']
        )
        const projectPath = new URL(project.url).pathname.toLowerCase()
        assert.ok(
          files[0].ServerRelativeUrl.toLowerCase().startsWith(`${projectPath}/`),
          `the attachment is not on the project's site: ${files[0].ServerRelativeUrl}`
        )
        // ... which the data layer reads back from there ...
        const [published] = await seriesReports()
        assert.equal(published?.id, reportId, 'the report is not in its series')
        assert.equal(published.published, true)
        const withAttachments = await portal.getStatusReportAttachments(published)
        assert.deepEqual(withAttachments.persistedSectionData, sectionData)
        // ... and nothing of it on the hub.
        assert.deepEqual(
          await hubItems('Lists_ProjectStatus_Title', `startswith(GtSiteId,'${siteId}')`),
          []
        )
        await deleteReport(reportId)
        reportId = undefined
        assert.deepEqual(await seriesReports(), [], 'the report is still there after the delete')
      } finally {
        if (reportId) await deleteReport(reportId)
      }
    })

    it('is found by search as the portfolio finds shielded projects', async (t) => {
      const hubSiteId = hub.context.pageContext.site.id.toString()
      const { PrimarySearchResults } = await hub.sp.search({
        // `DataAdapter._findShieldedProjects` in PortfolioWebParts.
        Querytext: `DepartmentId:{${hubSiteId}} ContentTypeId:${PROJECT_CONTENT_TYPE_ID}* -SiteId:${hubSiteId}`,
        SelectProperties: ['SiteId', 'SPWebUrl'],
        RowLimit: 500,
        TrimDuplicates: false
      })
      const found = PrimarySearchResults.some(
        (result: Record<string, any>) =>
          String(result.SPWebUrl ?? '').toLowerCase() === project.url.toLowerCase()
      )
      if (!found) {
        // A new or changed item takes search some time; past the grace it is a failure.
        const [item] = await projectList('Lists_ProjectProperties_Title')
          .items.select('Modified')
          .top(1)<Array<{ Modified: string }>>()
        const hours = (Date.now() - new Date(item?.Modified ?? 0).getTime()) / 3_600_000
        if (hours < INDEXING_GRACE_HOURS) {
          t.skip(
            `search has not indexed the project's properties item yet (changed ${hours.toFixed(1)} hours ago)`
          )
          return
        }
      }
      assert.ok(found, "search does not find the project's properties item on its site")
    })
  }
)
