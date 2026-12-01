/** How much of the archive Prosjektinformasjon shows: all of it, the status alone, or none. */
export type ArchiveMode = 'full' | 'statusOnly' | 'off'

/**
 * The archive part a page shows. «Bruk arkivfunksjonalitet» (`useArchive`) shows the status and
 * «Start arkivering». A page from before that switch, where the status was turned on with the old
 * one (`hideArchiveStatus: false`) and `useArchive` was never set, keeps the status without the
 * button until an editor sets the new switch; from then the new switch alone decides (F8).
 */
export function archiveMode(props: {
  useArchive?: boolean
  hideArchiveStatus?: boolean
}): ArchiveMode {
  if (props.useArchive) return 'full'
  if (props.useArchive === undefined && props.hideArchiveStatus === false) return 'statusOnly'
  return 'off'
}
