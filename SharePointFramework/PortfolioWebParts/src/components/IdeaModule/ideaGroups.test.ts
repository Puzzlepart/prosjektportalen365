import { groupIdeas } from './ideaGroups'

/** A process's choices, in its own words. */
const process = {
  registration: [
    { key: 'approve', choice: 'Godkjenn', recommendation: 'Anbefalt' },
    { key: 'reject', choice: 'Avvis', recommendation: 'Avslått' }
  ],
  processing: [{ key: 'approve', choice: 'Godkjenn', recommendation: 'Godkjent' }]
}

/** Ideas sorted by title, with their phase and priority as the formula writes it. */
const IDEAS = [
  { Id: 1, Title: 'Alfa', GtIdeaRecommendation: 'Anbefalt', GtIdeaPriority: ' Ikke satt' },
  { Id: 2, Title: 'Bravo', GtIdeaPriority: ' Bør ha' },
  {
    Id: 3,
    Title: 'Charlie',
    GtIdeaRecommendation: 'Anbefalt',
    GtIdeaDecision: 'Godkjent',
    GtIdeaPriority: ' Må ha'
  },
  { Id: 4, Title: 'Delta' },
  { Id: 5, Title: 'Echo', GtIdeaPriority: ' Bør ha' }
]

/**
 * The groups as name, count and the titles of their rows.
 *
 * @param groupBy What to group by
 */
function grouped(groupBy: 'phase' | 'priority') {
  const { items, groups } = groupIdeas(IDEAS, groupBy, process)
  return groups.map((group) => [
    group.name,
    group.count,
    items.slice(group.startIndex, group.startIndex + group.count).map((item) => item.Title)
  ])
}

describe('groupIdeas', () => {
  it('leaves the rows as they are without a grouping', () => {
    expect(groupIdeas(IDEAS, undefined, process)).toEqual({ items: IDEAS })
  })

  it("groups by phase in the flow's order, keeping the rows' order within each group (D36)", () => {
    expect(grouped('phase')).toEqual([
      ['Registrert', 3, ['Bravo', 'Delta', 'Echo']],
      ['I behandling', 1, ['Alfa']],
      ['Godkjent', 1, ['Charlie']]
    ])
  })

  it('puts the rejected in a group of their own after the phases (D98)', () => {
    const rejected = { Id: 6, Title: 'Foxtrot', GtIdeaRecommendation: 'Avslått' }
    const { items, groups } = groupIdeas([rejected, ...IDEAS], 'phase', process)
    expect(groups.map((group) => group.name)).toEqual([
      'Registrert',
      'I behandling',
      'Godkjent',
      'Avvist'
    ])
    expect(items[items.length - 1]).toBe(rejected)
  })

  it('groups by priority from «Må ha» to «Ikke satt», an idea without a priority with «Ikke satt» (D12)', () => {
    expect(grouped('priority')).toEqual([
      ['Må ha', 1, ['Charlie']],
      ['Bør ha', 2, ['Bravo', 'Echo']],
      ['Ikke satt', 2, ['Alfa', 'Delta']]
    ])
  })
})
