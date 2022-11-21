import React, { ReactNode, useEffect } from 'react'

import {
  DEFAULT_ICON_CONFIGS as IconParkDefaults,
  IconProvider as IconParkProvider
} from '@icon-park/react'
import { ConfigProvider as AntConfigProvider, message, theme as AntTheme } from 'antd'
import parse, { attributesToProps, Element, domToReact, Text } from 'html-react-parser'
import { useTranslation } from 'next-i18next'
import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'

import i18nConfig from '../../../next-i18next.config'
import { useAppContext } from '../../components/AppContext'
import ccHtml from '../cc_template'
import { AntLocaleMap, LanguageNames } from './languages'
import { useCcTheme } from '../cc_template/themeHook'

const { darkAlgorithm: antDarkAlgorithm } = AntTheme

const AppLayout: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { pathname, query } = useRouter()

  const { context } = useAppContext()

  const { t, i18n } = useTranslation('common')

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

      if (domNode.attribs?.href === '%brand_link%') {
        delete domNode.attribs.href
        return (
          <Link href="/" {...attributesToProps(domNode.attribs)}>
            {domToReact(domNode.children, bodyOptions)}
          </Link>
        )
      }

      if (domNode.attribs?.id === 'cc-nightswitch' && domNode.attribs?.onclick === 'nightswitch()') {
        delete domNode.attribs.onclick

        return (<>
          {React.createElement(
            domNode.name,
            {
              ...attributesToProps(domNode.attribs),
              onClick: () => globalThis.nightswitch()
            },
            domToReact(domNode.children, bodyOptions)
          )}
        </>)
      }

      if (domNode.attribs?.id === 'cc-language-menu') {
        return (<>
          {React.createElement(
            domNode.name,
            attributesToProps(domNode.attribs),
            i18nConfig.i18n.locales.map(l => {
              return (
                <Link
                  locale={l} key={l} lang={l}
                  href={{ pathname, query }}
                  className="dropdown-item"
                >
                  {LanguageNames[l]}
                </Link>
              )
            })
          )}
        </>)
      }

      if (domNode.attribs?.id === 'root') {
        return (
          <AntConfigProvider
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
          </AntConfigProvider>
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
            {domToReact(domNode.children, options)}
          </>
        )
      }

      if (domNode.name === 'head') {
        return (
          <Head>
            {domToReact(domNode.children, headOptions)}
          </Head>
        )
      }

      if (domNode.name === 'body') {
        return (
          <>
            {domToReact(domNode.children, bodyOptions)}
          </>
        )
      }
    }
  }

  useEffect(() => {
    message.config({ top: 75 })
  }, [])

  return (
    <React.StrictMode>
      {parse(ccHtml, options)}
    </React.StrictMode>
  )
}

export default AppLayout
