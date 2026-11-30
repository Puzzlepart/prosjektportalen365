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
