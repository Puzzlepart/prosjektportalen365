import resource from 'SharedResources'
import {
  computePriority,
  computeScore,
  countScored,
  getPriorityLevel,
  getScoringCriteria,
  levelNumber,
  readPriorityRule,
  readScoring
} from './ideaScoring'

/** The criteria's levels as the templates word them, each starting with its number. */
const level = (number: number) => `${number}=Nivå ${number}`

/** The five criteria, all set. */
const ALL_SET = {
  GtIdeaStrategicValue: level(5),
  GtIdeaQualityBenefit: level(4),
  GtIdeaEconomicBenefit: level(4),
  GtIdeaOperationalNeed: level(3),
  GtIdeaRisk: level(3)
}

/**
 * The priority field as SharePoint gives it: its formula in the schema with the fields' bare
 * internal names, escaped, in the shape the install script writes (D11, D12), the names starting
 * with the space characters it sorts on.
 */
const PRIORITY_FIELD: any = {
  internalName: 'GtIdeaPriority',
  SchemaXml:
    '<Field Type="Calculated" Name="GtIdeaPriority"><Formula>=IF(OR(ISBLANK(GtIdeaStrategicValue),' +
    'ISBLANK(GtIdeaQualityBenefit),ISBLANK(GtIdeaEconomicBenefit),ISBLANK(GtIdeaOperationalNeed),' +
    'ISBLANK(GtIdeaRisk)),&quot;\u2006Ikke satt&quot;,IF(GtIdeaScore&gt;22,&quot;\u2000Må ha&quot;,' +
    'IF(GtIdeaScore&gt;16,&quot;\u2001Bør ha&quot;,IF(GtIdeaScore&gt;8,&quot;\u2002Kan ha&quot;,' +
    '&quot;\u2003Skal ikke ha&quot;))))</Formula></Field>'
}

/** The formula as the install script writes it: the fields' names in brackets, entities escaped. */
const BRACKETED_FIELD: any = {
  internalName: 'GtIdeaPriority',
  SchemaXml:
    '<Field Type="Calculated"><Formula>=IF(OR(ISBLANK([Strategisk verdi]),ISBLANK([Risiko])),' +
    '&quot;&#8198;Ikke satt&quot;,IF([Score]&gt;22,&quot;&#8192;Må ha&quot;,IF([Score]&gt;16,' +
    '&quot;&#8193;Bør ha&quot;,IF([Score]&gt;8,&quot;&#8194;Kan ha&quot;,&quot;&#8195;Skal ikke ' +
    'ha&quot;))))</Formula></Field>'
}

describe('getScoringCriteria', () => {
  it("gives the five criteria in order, named and worded by the list's fields, a missing field by the templates' name without levels", () => {
    const fields: any[] = [
      { internalName: 'GtIdeaRisk', displayName: 'Risiko (egen)', choices: [level(1), level(5)] }
    ]
    const criteria = getScoringCriteria(fields)
    expect(criteria.map(({ fieldName }) => fieldName)).toEqual([
      'GtIdeaStrategicValue',
      'GtIdeaQualityBenefit',
      'GtIdeaEconomicBenefit',
      'GtIdeaOperationalNeed',
      'GtIdeaRisk'
    ])
    expect(criteria[0]).toEqual({
      fieldName: 'GtIdeaStrategicValue',
      title: resource.SiteFields_GtIdeaStrategicValue_DisplayName,
      levels: []
    })
    expect(criteria[4]).toEqual({
      fieldName: 'GtIdeaRisk',
      title: 'Risiko (egen)',
      levels: [level(1), level(5)]
    })
  })
})

describe('the score', () => {
  it("reads a level's number from its text's first character, as the list's formulas do", () => {
    expect([level(4), '5=Målbar effekt', 'Ingen', '', undefined].map(levelNumber)).toEqual([
      4,
      5,
      undefined,
      undefined,
      undefined
    ])
  })

  it('adds the five numbers and the adjustment, a criterion not set as 0', () => {
    expect(computeScore(ALL_SET)).toBe(19)
    expect(computeScore(ALL_SET, -2)).toBe(17)
    expect(computeScore({ GtIdeaRisk: level(5) }, 1)).toBe(6)
    expect(computeScore(ALL_SET, NaN)).toBe(19)
    expect([countScored(ALL_SET), countScored({ GtIdeaRisk: level(5) }), countScored({})]).toEqual([
      5, 1, 0
    ])
  })
})

describe('readScoring', () => {
  it('gives each criterion its level and number, and the adjustment with its sign and comment', () => {
    const { criteria, adjustment } = readScoring({
      GtIdeaRisk: level(5),
      GtIdeaManualScore: 2,
      GtIdeaManualComment: 'Haster'
    })
    expect(criteria.map(({ number }) => number)).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
      5
    ])
    expect(criteria[4].level).toBe(level(5))
    expect(adjustment).toEqual({
      label: resource.SiteFields_GtIdeaManualScore_DisplayName,
      value: '+2',
      comment: 'Haster'
    })
  })

  it('has no adjustment when it is zero or not set', () => {
    expect(readScoring({ GtIdeaManualScore: 0 }).adjustment).toBeUndefined()
    expect(readScoring({}).adjustment).toBeUndefined()
  })
})

describe('the priority', () => {
  it("reads the rule from the list's formula as SharePoint stores it, in the formula's order (D11)", () => {
    expect(readPriorityRule([PRIORITY_FIELD])).toEqual({
      notSet: ' Ikke satt',
      limits: [
        { above: 22, name: ' Må ha' },
        { above: 16, name: ' Bør ha' },
        { above: 8, name: ' Kan ha' }
      ],
      otherwise: ' Skal ikke ha'
    })
  })

  it('reads the fields in brackets and escaped characters, as the install script writes them', () => {
    expect(readPriorityRule([BRACKETED_FIELD])).toEqual(readPriorityRule([PRIORITY_FIELD]))
  })

  it('reads no rule from a formula of another shape, or from a list without the field', () => {
    const older: any = {
      internalName: 'GtIdeaPriority',
      SchemaXml: '<Field><Formula>=IF([Score]&gt;22,"Må ha","Skal ikke ha")</Formula></Field>'
    }
    expect(readPriorityRule([older])).toBeUndefined()
    expect(readPriorityRule([])).toBeUndefined()
    expect(readPriorityRule(undefined)).toBeUndefined()
  })

  it('is «Ikke satt» until all five criteria are set, then by the limits, each one «over» (D12)', () => {
    const rule = readPriorityRule([PRIORITY_FIELD])
    const fourSet = { ...ALL_SET, GtIdeaRisk: undefined }
    expect(computePriority(rule, fourSet, 25)).toBe(' Ikke satt')
    expect([23, 22, 17, 16, 9, 8, 0].map((score) => computePriority(rule, ALL_SET, score))).toEqual(
      [' Må ha', ' Bør ha', ' Bør ha', ' Kan ha', ' Kan ha', ' Skal ikke ha', ' Skal ikke ha']
    )
  })

  it("tells a priority's level by its place in the formula's order, not by its name, and «Ikke satt» and others as not set (D103)", () => {
    expect(
      [' Må ha', ' Bør ha', ' Kan ha', ' Skal ikke ha', ' Ikke satt', 'Annet', undefined].map(
        getPriorityLevel
      )
    ).toEqual(['must', 'should', 'could', 'wont', 'notSet', 'notSet', 'notSet'])
  })
})
