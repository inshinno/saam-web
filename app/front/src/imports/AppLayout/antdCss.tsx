import React from 'react'

import { createCache, extractStyle, StyleProvider } from '@ant-design/cssinjs'

// eslint-disable-next-line @next/next/no-document-import-in-page
import Document, { type DocumentInitialProps, type DocumentContext } from 'next/document'

const addAntdCssInitialProps = async (
  ctx: DocumentContext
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

  const props = await Document.getInitialProps(ctx)
  const antdStyle = extractStyle(antdCssCache, true)

  return {
    ...props,
    styles: (
      <>
        <style dangerouslySetInnerHTML={{ __html: antdStyle }} />
        { props.styles }
      </>
    )
  }
}

export { addAntdCssInitialProps }
