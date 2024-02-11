import React from 'react'

import { createCache, extractStyle, StyleProvider } from '@ant-design/cssinjs'

// eslint-disable-next-line @next/next/no-document-import-in-page
import { type DocumentInitialProps, type DocumentContext } from 'next/document'

const addAntdCssInitialProps = async (
  ctx: DocumentContext, props: DocumentInitialProps
): Promise<DocumentInitialProps> => {
  const antdCssCache = createCache()

  const originalRenderPage = ctx.renderPage
  ctx.renderPage = async (options) => await originalRenderPage({
    ...options,
    enhanceApp: (App) => (props) => (
      <StyleProvider cache={antdCssCache}>
        <App {...props} />
      </StyleProvider>
    )
  })

  const antdStyle = extractStyle(antdCssCache, true)

  return {
    ...props,
    styles: (
      <>
        { props.styles }
        <style dangerouslySetInnerHTML={{ __html: antdStyle }} />
      </>
    )
  }
}

export { addAntdCssInitialProps }
