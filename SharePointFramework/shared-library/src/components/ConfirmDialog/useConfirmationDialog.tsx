import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  FluentProvider,
  IdPrefixProvider,
  useId
} from '@fluentui/react-components'
import React, { useCallback, useRef, useState } from 'react'
import { customLightTheme } from '../../util'
import { useFocusContentOnOpen } from '../../util/useFocusContentOnOpen'
import { ConfirmDialogResponseValue, IConfirmDialogProps, UseConfirmationDialog } from './types'

/**
 * Confirm an action with the user. Returns the dialog element to render and a
 * function that opens it and resolves with the response the user picked. As it
 * closes, the focus goes back to the control it was opened from, however it was
 * answered.
 *
 * Replaces `useConfirmationDialog` from `pzl-react-reusable-components`, which
 * was built on Fluent UI v8 and carried its own copies of React, Fluent v8 and
 * Fluent v9. The API is the same, so call sites only change their import.
 *
 * @example
 * const [confirmDialog, getResponse] = useConfirmationDialog()
 * const confirmed = await getResponse({
 *   title: strings.ConfirmDeleteTitle,
 *   subText: strings.ConfirmDeleteSubText,
 *   responses: [[strings.Delete, true, true], [strings.Cancel, false, false]]
 * })
 */
export function useConfirmationDialog(): UseConfirmationDialog {
  const fluentProviderId = useId('fp-confirm-dialog')
  const contentId = useId('confirm-dialog-content')
  const [state, setState] = useState<{
    props: IConfirmDialogProps
    resolve: (value: ConfirmDialogResponseValue) => void
  }>(null)

  // The focus starts on the dialog, not on an answer: a screen reader reads its title and its
  // question first, and Tab goes on to the answers (Puzzlepart/prosjektportalen365-testing#132).
  // Enter as it opens answers nothing; on the first answer, which confirms («Slett»), it deleted
  // (WCAG 3.3.4).
  const focusContent = useFocusContentOnOpen(!!state)
  const surfaceRef = focusContent.ref
  // The control the dialog was opened from, which gets the focus back as it closes.
  const openerRef = useRef<HTMLElement | null>(null)

  const getResponse = useCallback(
    (props: IConfirmDialogProps) =>
      new Promise<ConfirmDialogResponseValue>((resolve) => {
        const doc = surfaceRef.current?.ownerDocument ?? document
        const active = doc.activeElement as HTMLElement | null
        // Opened from the answer to a dialog, it gives the focus back to where that one was opened
        // from: the answer has left the page by then.
        if (active && active !== doc.body && !surfaceRef.current?.contains(active)) {
          openerRef.current = active
        }
        setState({ props, resolve })
      }),
    [surfaceRef]
  )

  /**
   * Gives the focus back to the control the dialog was opened from, once the dialog has closed
   * (WCAG 2.4.3). Fluent's restorer does so only after keyboard use: answered with the mouse, or by
   * a screen reader's click, the dialog left the focus on the page, and a screen reader started
   * again at the top. Not when the control has left the page, or the focus has moved on, such as to
   * a field the caller focused after the answer.
   */
  const giveFocusBack = useCallback(() => {
    const opener = openerRef.current
    openerRef.current = null
    if (!opener?.isConnected) return
    const doc = opener.ownerDocument
    const active = doc.activeElement
    if (active && active !== doc.body && !surfaceRef.current?.contains(active)) return
    opener.focus()
  }, [surfaceRef])

  const respond = useCallback(
    (value: ConfirmDialogResponseValue) => {
      // Close first, so a caller that opens a second dialog from its `then`
      // does not race the closing animation of this one.
      setState(null)
      state?.resolve(value)
    },
    [state]
  )

  const element = (
    <IdPrefixProvider value={fluentProviderId}>
      <FluentProvider theme={customLightTheme}>
        <Dialog
          open={!!state}
          onOpenChange={(_, data) => {
            // Escape or a click outside counts as no answer, not as the first
            // response, which would otherwise confirm a destructive action.
            if (!data.open) respond(undefined)
          }}
          // Once the dialog has faded out and is about to leave the page. A dialog opened again
          // before then cancels the fade, and the focus goes back as that one closes.
          surfaceMotion={{
            onMotionFinish: (_, { direction }) => {
              if (direction === 'exit') giveFocusBack()
            }
          }}
        >
          {/* Described by its text, so a screen reader reads the question with the title as the
              dialog opens and takes the focus. */}
          <DialogSurface aria-describedby={contentId} {...focusContent}>
            <DialogBody>
              {state?.props.title && <DialogTitle>{state.props.title}</DialogTitle>}
              <DialogContent id={contentId}>
                {state?.props.subText}
                {state?.props.children}
              </DialogContent>
              <DialogActions>
                {(state?.props.responses ?? []).map(([label, value, isPrimary], index) => (
                  <Button
                    key={index}
                    appearance={isPrimary ? 'primary' : 'secondary'}
                    onClick={() => respond(value)}
                  >
                    {label}
                  </Button>
                ))}
              </DialogActions>
            </DialogBody>
          </DialogSurface>
        </Dialog>
      </FluentProvider>
    </IdPrefixProvider>
  )

  return [element, getResponse]
}
