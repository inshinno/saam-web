import type React from 'react'

const headerToggle: React.EffectCallback = () => {
  const ccHeader = document.getElementById('cc-header')
  if (ccHeader == null) return

  let headerHeight = ccHeader.getBoundingClientRect().height

  const setHeaderVisible = (v: boolean): void => {
    if (v) {
      ccHeader.style.marginTop = ''
    } else {
      ccHeader.style.marginTop = `${-headerHeight}px`
    }
  }

  const resizeObserver = new ResizeObserver(() => {
    headerHeight = ccHeader.getBoundingClientRect().height
    if (parseFloat(ccHeader.style.marginTop) < 0) {
      ccHeader.style.marginTop = `${-headerHeight}px`
    }
  })

  let lastScroll = 0
  let ticking = false

  const wheelListener = (ev: WheelEvent): void => {
    lastScroll = ev.deltaY

    if (!ticking) {
      setTimeout(() => {
        setHeaderVisible(lastScroll < 0)
        ticking = false
      }, 100)
      ticking = true
    }
  }

  resizeObserver.observe(ccHeader)
  document.addEventListener('wheel', wheelListener)

  return (): void => {
    resizeObserver.disconnect()
    document.removeEventListener('wheel', wheelListener)
    setHeaderVisible(true)
  }
}

export default headerToggle
