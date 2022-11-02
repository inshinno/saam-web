import React from 'react'

import parse, { attributesToProps, domToReact } from 'html-react-parser'
import { Head, Html, Main, NextScript } from 'next/document'

import ccHtml from '../imports/cc_template'

const Document: React.FC = () => {
  const options = {
    replace: (domNode) => {
      if (domNode.name === 'html') {
        delete domNode.attribs.lang

        return (
          <Html {...attributesToProps(domNode.attribs)}>
            {domToReact(domNode.children, options)}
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
          <script>{`
            /*
            @licstart  The following is the entire license notice for the
            JavaScript code in this page.

            Copyright (C) 2021

            The JavaScript code in this page is free software: you can
            redistribute it and/or modify it under the terms of the GNU
            General Public License (GNU GPL) as published by the Free Software
            Foundation, either version 3 of the License, or (at your option)
            any later version.  The code is distributed WITHOUT ANY WARRANTY;
            without even the implied warranty of MERCHANTABILITY or FITNESS
            FOR A PARTICULAR PURPOSE.  See the GNU GPL for more details.

            As additional permission under GNU GPL version 3 section 7, you
            may distribute non-source (e.g., minimized or compacted) forms of
            that code without the copy of the GNU GPL normally required by
            section 4, provided you include this license notice and a URL
            through which recipients can access the Corresponding Source.

            @licend  The above is the entire license notice
            for the JavaScript code in this page.
            */
          `}</script>

          {domToReact(domNode.children, options)}
        </Head>
      }

      if (['title', 'meta'].includes(domNode.name)) {
        return <></>
      }
    }
  }

  return <>{ parse(ccHtml, options) }</>
}

export default Document
