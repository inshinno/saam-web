import { useEffect, useState } from 'react'

const useCcTheme = (): string | undefined => {
  const attrName = 'theme'
  const domSelector = ':root'

  const [theme, setTheme] = useState<string | undefined>()

  useEffect(() => {
    const domElement = document.querySelector(domSelector) as HTMLElement
    if (domElement == null) {
      throw new Error('bindDomAttrWithState on null domElement')
    }

    const initialVal = domElement.dataset[attrName]
    setTheme(initialVal)

    const observer = new MutationObserver(
      () => {
        const newVal = domElement.dataset[attrName]
        setTheme(newVal)
      }
    )

    observer.observe(
      domElement,
      {
        attributes: true,
        attributeFilter: ['data-' + attrName],
        childList: false,
        subtree: false
      }
    )

    return () => observer.disconnect()
  }, [])

  return theme
}

export { useCcTheme }
