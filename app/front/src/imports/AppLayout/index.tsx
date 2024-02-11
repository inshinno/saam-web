import React, { type ReactNode } from 'react'

import {
  DEFAULT_ICON_CONFIGS as IconParkDefaults,
  IconProvider as IconParkProvider
} from '@icon-park/react'
import { ConfigProvider as AntdConfigProvider, theme as AntdTheme } from 'antd'
import parse, { attributesToProps, type DOMNode, domToReact, type Element, type Text } from 'html-react-parser'
import { useTranslation } from 'next-i18next'
import Head from 'next/head'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'

import i18nConfig from '../../../next-i18next.config.js'
import { useAppContext } from '../../components/AppContext'
import ccHtml from '../cc_template/html'
import { useCcTheme } from '../cc_template/themeHook'
import { AntLocaleMap, LanguageNames } from './languages'

const { darkAlgorithm: antDarkAlgorithm } = AntdTheme

const AppLayout: React.FC<{ children: ReactNode }> = ({ children }) => {
  const pathname = usePathname()
  const query = Object.fromEntries(useSearchParams().entries())

  const { t, i18n } = useTranslation('common')

  const { context } = useAppContext()
  const ccTheme = useCcTheme()

  const headOptions = {
    trim: true,

    replace: (domNode: Element) => {
      if (domNode.name === 'title') {
        return (
          <title>
            {(domNode.children[0] as Text).data.replace(
              '%ASCII_Player%',
              context.title ?? t('ASCII Player')
            )}
          </title>
        )
      }

      if (!['title', 'meta'].includes(domNode.name)) {
        return <></>
      }
    }
  }

  const bodyOptions = {
    trim: true,

    replace: (domNode: Element) => {
      if (domNode.attribs?.id === 'cc-title') {
        return <>{t('ASCII Player')}</>
      }

      if (domNode.name === 'header') {
        if (domNode.parent != null && 'name' in domNode.parent) {
          if (domNode.parent.name === 'body') {
            domNode.attribs.id = 'cc-header'
          }
        }
      }

      if (domNode.attribs?.href === '%brand_link%') {
        delete domNode.attribs.href
        return (
          <Link href="/" {...attributesToProps(domNode.attribs)}>
            {domToReact(domNode.children as DOMNode[], bodyOptions)}
          </Link>
        )
      }

      if (domNode.attribs?.onclick === 'nightswitch()') {
        delete domNode.attribs.onclick

        return (<>
          {React.createElement(
            domNode.name,
            {
              ...attributesToProps(domNode.attribs),
              onClick: () => globalThis.nightswitch()
            },
            domToReact(domNode.children as DOMNode[], bodyOptions)
          )}
        </>)
      }

      if (domNode.attribs?.id === 'cc-language-menu') {
        const languageLinks = (
          i18nConfig.i18n.locales.map(l => (
            <Link
              locale={l} key={l} lang={l}
              href={{ pathname, query }}
            >
              {LanguageNames[l]}
            </Link>
          ))
        )

        return (<>
          {React.createElement(
            domNode.name,
            attributesToProps(domNode.attribs),
            languageLinks
          )}
        </>)
      }

      if (domNode.attribs?.id === 'root') {
        return (
          <AntdConfigProvider
            locale={AntLocaleMap[i18n.language]}
            autoInsertSpaceInButton={false}
            theme={{
              token: {
                colorPrimary: '#4c8cfa'
              },
              algorithm: ccTheme === 'dark' ? antDarkAlgorithm : undefined
            }}
          >
            <IconParkProvider value={{ ...IconParkDefaults, strokeWidth: 3 }}>
              {children}
            </IconParkProvider>
          </AntdConfigProvider>
        )
      }
    }
  }

  const options = {
    trim: true,

    replace: (domNode: Element) => {
      if (domNode.name === 'html') {
        return (
          <>
            {domToReact(domNode.children as DOMNode[], options)}
          </>
        )
      }

      if (domNode.name === 'head') {
        return (
          <Head>
            {domToReact(domNode.children as DOMNode[], headOptions)}
          </Head>
        )
      }

      if (domNode.name === 'body') {
        return (
          <>
            {domToReact(domNode.children as DOMNode[], bodyOptions)}
          </>
        )
      }
    }
  }

  return (
    <React.StrictMode>
      {parse(ccHtml, options)}
    </React.StrictMode>
  )
}

export default AppLayout
