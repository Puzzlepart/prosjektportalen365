import resource from 'SharedResources'

/**
 * The benefit overview's category as Norwegian hubs stored it before 1.14.0, when the resource
 * `Lists_DataSources_Category_BenefitOverview` became «Nytteoversikt». A web part keeps the
 * category it was made with, and so do the data sources and columns an organization made itself,
 * so the two names mean one category. The English name never changed.
 */
export const LEGACY_BENEFIT_OVERVIEW_CATEGORY = 'Gevinstoversikt'

/**
 * The titles of that category's four data sources up to 1.13.1. The upgrade to 1.14.0 added the
 * same four under today's titles and left these in the hub's list.
 */
const SUPERSEDED_BENEFIT_DATA_SOURCES = [
  'Alle gevinstelementer',
  'Gevinstelementer på porteføljenivå',
  'Alle gevinstelementer for prosjektet',
  'Alle gevinstelementer for underområder'
]

/** The names the benefit overview's category goes by: today's, then the one before 1.14.0. */
function benefitOverviewCategories(): string[] {
  const current = resource.Lists_DataSources_Category_BenefitOverview
  return current && current !== LEGACY_BENEFIT_OVERVIEW_CATEGORY
    ? [current, LEGACY_BENEFIT_OVERVIEW_CATEGORY]
    : [LEGACY_BENEFIT_OVERVIEW_CATEGORY]
}

/**
 * Tells whether a data source's category is the benefit overview's, under today's name or the
 * earlier one: its items are then read with their measurement indicators and follow-ups.
 */
export function isBenefitOverviewCategory(category: string): boolean {
  if (!category) return false
  return benefitOverviewCategories().some((name) => category.startsWith(name))
}

/**
 * Tells whether two data source categories are the same one: equal, or both a name of the benefit
 * overview's. A column of either name then shows in a web part of the other.
 */
export function isSameDataSourceCategory(category: string, other: string): boolean {
  if (category === other) return true
  const names = benefitOverviewCategories()
  return names.includes(category) && names.includes(other)
}

/**
 * The categories whose data sources a web part of `category` lists: its own, and for the benefit
 * overview under today's name the earlier name too, where the views an organization made before
 * 1.14.0 are. A web part that still has the earlier name lists what it always did.
 */
export function getDataSourceCategories(category: string): string[] {
  const [current, ...earlier] = benefitOverviewCategories()
  return category === current ? [current, ...earlier] : [category]
}

/**
 * Tells whether a data source is one of the four the upgrade to 1.14.0 replaced: it has the
 * earlier category and one of their titles. Beside today's four it would show each view twice.
 */
export function isSupersededBenefitDataSource(title: string, category: string): boolean {
  return (
    category === LEGACY_BENEFIT_OVERVIEW_CATEGORY && SUPERSEDED_BENEFIT_DATA_SOURCES.includes(title)
  )
}
