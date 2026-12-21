import resource from 'SharedResources'
import {
  getDataSourceCategories,
  isBenefitOverviewCategory,
  isSameDataSourceCategory,
  isSupersededBenefitDataSource,
  LEGACY_BENEFIT_OVERVIEW_CATEGORY
} from './benefitOverviewCategory'

/**
 * The benefit overview's category has had two names on Norwegian hubs: «Gevinstoversikt» until
 * 1.13.1 and the resource's value since. Pages, columns and views from before 1.14.0 keep the
 * first, so the code takes the two for one category.
 */
const TODAY = resource.Lists_DataSources_Category_BenefitOverview

describe('the benefit overview category under its two names', () => {
  it('has another name today than before 1.14.0, in the language the tests run in', () => {
    expect(LEGACY_BENEFIT_OVERVIEW_CATEGORY).toBe('Gevinstoversikt')
    expect(TODAY).toBeTruthy()
    expect(TODAY).not.toBe(LEGACY_BENEFIT_OVERVIEW_CATEGORY)
  })

  it('knows the benefit overview by either name, and by a name that starts with one, as before', () => {
    expect(isBenefitOverviewCategory(TODAY)).toBe(true)
    expect(isBenefitOverviewCategory(LEGACY_BENEFIT_OVERVIEW_CATEGORY)).toBe(true)
    expect(isBenefitOverviewCategory(`${TODAY} (program)`)).toBe(true)
    expect(isBenefitOverviewCategory('Leveranseoversikt')).toBe(false)
  })

  it('takes a data source without a category for another kind, where it used to throw', () => {
    expect(isBenefitOverviewCategory(undefined)).toBe(false)
    expect(isBenefitOverviewCategory(null)).toBe(false)
    expect(isBenefitOverviewCategory('')).toBe(false)
  })

  it('takes the two names for the same category, and no other pair of different names', () => {
    expect(isSameDataSourceCategory(TODAY, LEGACY_BENEFIT_OVERVIEW_CATEGORY)).toBe(true)
    expect(isSameDataSourceCategory(LEGACY_BENEFIT_OVERVIEW_CATEGORY, TODAY)).toBe(true)
    expect(isSameDataSourceCategory('Leveranseoversikt', 'Leveranseoversikt')).toBe(true)
    expect(isSameDataSourceCategory('Leveranseoversikt', TODAY)).toBe(false)
    expect(isSameDataSourceCategory(null, TODAY)).toBe(false)
    // A name that only starts like the category's is an organization's own category.
    expect(isSameDataSourceCategory(`${TODAY} (program)`, LEGACY_BENEFIT_OVERVIEW_CATEGORY)).toBe(
      false
    )
  })

  it("lists the earlier name's data sources in a web part with today's name, and nothing more in any other", () => {
    expect(getDataSourceCategories(TODAY)).toEqual([TODAY, LEGACY_BENEFIT_OVERVIEW_CATEGORY])
    expect(getDataSourceCategories(LEGACY_BENEFIT_OVERVIEW_CATEGORY)).toEqual([
      LEGACY_BENEFIT_OVERVIEW_CATEGORY
    ])
    expect(getDataSourceCategories('Leveranseoversikt')).toEqual(['Leveranseoversikt'])
  })

  it('knows the four data sources the upgrade to 1.14.0 replaced by their titles in the earlier category', () => {
    for (const title of [
      'Alle gevinstelementer',
      'Gevinstelementer på porteføljenivå',
      'Alle gevinstelementer for prosjektet',
      'Alle gevinstelementer for underområder'
    ]) {
      expect(isSupersededBenefitDataSource(title, LEGACY_BENEFIT_OVERVIEW_CATEGORY)).toBe(true)
    }
    // An organization's own view in the earlier category, and a row someone gave today's category.
    expect(isSupersededBenefitDataSource('Gevinster i år', LEGACY_BENEFIT_OVERVIEW_CATEGORY)).toBe(
      false
    )
    expect(isSupersededBenefitDataSource('Alle gevinstelementer', TODAY)).toBe(false)
  })
})
