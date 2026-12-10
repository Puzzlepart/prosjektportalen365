/**
 * Reads ampersand-separated fragment entries into a map: a whole number as a number, any other
 * value as its text.
 *
 * @param lowerCase Lowercases the entire fragment before parsing, including its values.
 */
export function parseUrlHash(lowerCase: boolean = false) {
  let hash = document.location.hash.substring(1)
  if (lowerCase) {
    hash = hash.toLowerCase()
  }
  return hash.split('&').reduce((entries, entry) => {
    const [key, value] = entry.split('=')
    if (key && value) {
      // Every value was read with `parseInt` until 1.16 (`Number.isNaN` of a text is false), so a
      // text became NaN: the portfolio overview's `groupBy` was lost on a reload.
      entries.set(key, /^-?\d+$/.test(value) ? parseInt(value, 10) : value)
    }
    return entries
  }, new Map<string, string | number>())
}
