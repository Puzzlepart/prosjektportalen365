import {
  Toast,
  ToastBody,
  ToastIntent,
  ToastTitle,
  useToastController
} from '@fluentui/react-components'
import React, { useCallback } from 'react'

/**
 * Tells in a toaster what an action did, or why it failed: a toast is seen, and read by a screen
 * reader through the toaster's own live region (WCAG 4.1.3).
 *
 * @param toasterId The id of the `Toaster` to show the toasts in
 * @returns `(intent, title, body?)`, which shows a toast with the title and the body under it
 */
export function useNotify(
  toasterId: string
): (intent: ToastIntent, title: string, body?: string) => void {
  const { dispatchToast } = useToastController(toasterId)
  return useCallback(
    (intent: ToastIntent, title: string, body?: string) =>
      dispatchToast(
        <Toast appearance='inverted'>
          <ToastTitle>{title}</ToastTitle>
          {body && <ToastBody>{body}</ToastBody>}
        </Toast>,
        { intent }
      ),
    [dispatchToast]
  )
}
