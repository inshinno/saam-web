import React, { useCallback, useEffect, useRef } from 'react'

import { useRouter } from 'next/router'

const useLeavingPrompt = (
  enabled: boolean,
  warningText: string
): void => {
  type ListenersRef = [(e: BeforeUnloadEvent) => string, (url: string) => void]
  const listeners: React.MutableRefObject<ListenersRef | undefined> = useRef()

  const router = useRouter()

  const updater = useCallback(() => {
    const handleRouteAway = (url: string): void => {
      if (url.endsWith(router.asPath)) return // route in the same page
      if (window.confirm(warningText)) return

      // Restore values that have changed as the history goes back or forth
      // url
      const currentPath = history.state.as as string
      if (typeof currentPath === 'string' && !currentPath.endsWith(router.asPath)) {
        history.pushState(history.state, '', history.state.as)
        void router.push(router.asPath, router.asPath, { shallow: true })
      }
      // title
      const titleElement = document.getElementsByTagName('title')[0]
      if (titleElement != null) {
        // eslint-disable-next-line no-self-assign
        titleElement.innerText = titleElement.innerText
      }

      router.events.emit('routeChangeError')
      // eslint-disable-next-line @typescript-eslint/no-throw-literal
      throw 'routeChange aborted: Please ignore this error.'
    }

    const handleWindowAway = (e: BeforeUnloadEvent): string => {
      e.preventDefault()
      return (e.returnValue = warningText)
    }

    const unregisterListeners = (): void => {
      const l = listeners.current
      if (l == null) return
      window.removeEventListener('beforeunload', l[0])
      router.events.off('routeChangeStart', l[1])
      listeners.current = undefined
    }

    const registerListeners = (): void => {
      unregisterListeners()
      window.addEventListener('beforeunload', handleWindowAway)
      router.events.on('routeChangeStart', handleRouteAway)
      listeners.current = [handleWindowAway, handleRouteAway]
    }

    if (enabled) {
      if (listeners.current == null) registerListeners()
    } else {
      if (listeners.current != null) unregisterListeners()
    }

    return unregisterListeners
  }, [enabled, router, warningText])

  useEffect(updater, [updater])
}

export { useLeavingPrompt }
