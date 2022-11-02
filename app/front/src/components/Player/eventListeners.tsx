import React from 'react'

const listenersHook = (
  aifRef: React.RefObject<HTMLElement>
): (() => void) => () => {
  const toggleFullscreen = (): void => {
    if (document.fullscreenElement != null) {
      void document.exitFullscreen()
    } else {
      const aifBoundary = document.getElementById('aifBoundary')
      void aifBoundary?.requestFullscreen()
        .then(() => {
          screen.orientation.lock('landscape').catch(undefined)
        })
    }
  }

  const keyListener = (e: KeyboardEvent): void => {
    switch (e.key) {
      case ' ':
        if (document.activeElement === document.body) {
          e.preventDefault()
          document.getElementById('playButton')?.click()
        }
        break

      case 'F11':
        e.preventDefault()
        toggleFullscreen()
        break
    }
  }

  const aifNode = aifRef.current
  const aifMouseListener = (e: MouseEvent): void => {
    if (e.detail >= 2) {
      e.preventDefault()
      toggleFullscreen()
    }
  }

  document.addEventListener('keydown', keyListener)
  aifNode?.addEventListener('mousedown', aifMouseListener)

  return () => {
    document.removeEventListener('keydown', keyListener)
    aifNode?.removeEventListener('mousedown', aifMouseListener)
  }
}

export { listenersHook }
