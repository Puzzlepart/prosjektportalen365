import { IPlannerTaskSPItem } from './types'

/**
 * Sorts Planner task rows into the order their buckets and tasks are created in: the buckets by
 * the lowest `GtSortOrder` among their tasks, and the tasks of a bucket by `GtSortOrder`. Buckets
 * that share their lowest `GtSortOrder` are sorted by name. Sorted by name alone, the buckets of a
 * template came in alphabetical order whatever its phases were («Gjennomføre» before «Idé»).
 *
 * @param items Planner task rows from the hub list or the template package
 */
export function sortPlannerTasks<T extends Pick<IPlannerTaskSPItem, 'GtCategory' | 'GtSortOrder'>>(
  items: T[]
): T[] {
  const firstInBucket = new Map<string, number>()
  for (const item of items) {
    const bucket = item.GtCategory ?? ''
    const sortOrder = item.GtSortOrder ?? 0
    const first = firstInBucket.get(bucket)
    if (first === undefined || sortOrder < first) firstInBucket.set(bucket, sortOrder)
  }
  return [...items].sort((a, b) => {
    const bucketA = a.GtCategory ?? ''
    const bucketB = b.GtCategory ?? ''
    if (bucketA === bucketB) return (a.GtSortOrder ?? 0) - (b.GtSortOrder ?? 0)
    const byFirst = (firstInBucket.get(bucketA) ?? 0) - (firstInBucket.get(bucketB) ?? 0)
    return byFirst || bucketA.localeCompare(bucketB)
  })
}

/**
 * The labels of the plan, in the order they take Planner's `category1`, `category2`, …: by the
 * first task that has each, the tasks sorted by bucket name and then by `GtSortOrder`. That is
 * the order the plans made before `sortPlannerTasks` got their labels in, and it must stay: a new
 * run of the setup writes the labels to a plan that exists, whose tasks keep the categories they
 * were given, so another order would show them with other labels.
 *
 * @param items Planner task rows from the hub list or the template package
 */
export function getPlannerLabels(
  items: Pick<IPlannerTaskSPItem, 'GtCategory' | 'GtSortOrder' | 'GtPlannerTags'>[]
): string[] {
  const labels: string[] = []
  const byBucketName = [...items].sort((a, b) =>
    a.GtCategory === b.GtCategory
      ? a.GtSortOrder - b.GtSortOrder
      : (a.GtCategory ?? '').localeCompare(b.GtCategory ?? '')
  )
  for (const item of byBucketName) {
    for (const label of (item.GtPlannerTags ?? '').split(';')) {
      if (label && !labels.includes(label)) labels.push(label)
    }
  }
  return labels
}
