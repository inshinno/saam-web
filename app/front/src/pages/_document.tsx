import React from 'react'

import parse, { attributesToProps, type DOMNode, domToReact, type Element } from 'html-react-parser'
import {
  Head, Html, Main, NextScript, type DocumentContext, type DocumentInitialProps
} from 'next/document'

import { addAntdCssInitialProps } from '../imports/AppLayout/antdCss'
import { License } from '../imports/AppLayout/license'
import ccHtml from '../imports/cc_template/html'

type GetInitialPropsType = (ctx: DocumentContext) => Promise<DocumentInitialProps>

const Document: React.FC & { getInitialProps: GetInitialPropsType } = () => {
  const options = {
    replace: (domNode: Element) => {
      if (domNode.name === 'html') {
        delete domNode.attribs.lang

        return (
          <Html {...attributesToProps(domNode.attribs)}>
            {domToReact(domNode.children as DOMNode[], options)}
          </Html>
        )
      }

      if (domNode.name === 'body') {
        return <body {...attributesToProps(domNode.attribs)}>
          <Main />
          <NextScript />
        </body>
      }

      if (domNode.name === 'head') {
        return <Head>
          <script>{License}</script>

          {domToReact(domNode.children as DOMNode[], options)}
        </Head>
      }

      if (
        domNode.name === 'link' && domNode.attribs.rel === 'stylesheet' &&
        ['/ex/bootstrap-material-design.min.css', '/cc.css'].includes(domNode.attribs.href)
      ) {
        return <></> // Handled in _app.tsx
      }

      if (['title', 'meta'].includes(domNode.name)) {
        return <></>
      }
    }
  }

  return <>{parse(ccHtml, options)}</>
}

Document.getInitialProps = async (ctx) => {
  return await addAntdCssInitialProps(ctx)
}

export default Document
