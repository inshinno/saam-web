import React, { startTransition, useCallback, useEffect, useMemo, useState } from 'react'

import { Badge, Button, Input, Menu, Modal, Skeleton, Spin, Typography } from 'antd'
import { useRouter } from 'next/router'
import { useTranslation } from 'next-i18next'
import Image from 'next/image'
import { CircleRightUp } from '@icon-park/react'
import Link from 'next/link'

import { CatalogList, matchHighlight } from '../../service/interface'
import clientCallApi from '../../service/fetch'
import { useAppContext } from '../AppContext'

import styles from './index.module.scss'

interface ChannelMenuProps {
  currentCatalogId?: string
  themeHue?: number
  open: boolean
  closeHandler: () => void
}

export const UploadActionKey = '__upload'

interface MenuItem {
  label: JSX.Element | string | null
  key: string
}

const ChannelMenu: React.FC<ChannelMenuProps> = ({
  currentCatalogId, themeHue, open, closeHandler
}) => {
  const router = useRouter()

  const [catalogList, setCatalogList] = useState<CatalogList>([])
  const [firstLoading, setFirstLoading] = useState(true)
  const [loading, setLoading] = useState(true)

  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState('')

  const { t } = useTranslation('common')

  const { context: { messageApi } } = useAppContext()

  useEffect(() => {
    if (open) {
      setLoading(true)
      clientCallApi('q', undefined, { s: highlight })
        .then(setCatalogList)
        .catch(err => messageApi.error(err.toString()))
        .finally(() => {
          setLoading(false)
          setFirstLoading(false)
        })
    }
  }, [open, highlight])

  const menuData = useMemo(() => {
    const uploadAction: MenuItem = {
      label: t('Upload new video...'),
      key: UploadActionKey
    }

    enum NamePartType { Secondary, /* Main, */ Highlight }

    interface NamePart {
      begin: number
      end: number
      type: NamePartType
    }

    const extractParts = (name: string): NamePart[] => {
      let parts: NamePart[]

      const secondaryExp = /^.*?「|」.*?$|」.*?「|\s*?[【（([].*?[】）)\]]\s*?/gm
      parts = Array.from(
        name.matchAll(secondaryExp),
        m => ({
          begin: m.index ?? 0,
          end: (m.index ?? 0) + m[0].length,
          type: NamePartType.Secondary
        })
      )

      if (highlight !== '') {
        let i0 = 0
        let i = matchHighlight(name, highlight)

        while (i !== -1) {
          const thisIndex = i0 + i
          i0 = thisIndex + highlight.length
          i = matchHighlight(name.substring(i0), highlight) // for next cycle

          let coverBegin = parts.findIndex(it => it.end > thisIndex)
          if (coverBegin === -1) coverBegin = parts.length

          let coverEnd = parts.findIndex(it => it.end > i0)
          if (coverEnd === -1) coverEnd = parts.length

          const beforeParts = parts.slice(0, coverBegin)
          const afterParts = parts.slice(coverEnd)

          if (coverBegin < parts.length && parts[coverBegin].begin < thisIndex) {
            beforeParts.push({
              begin: parts[coverBegin].begin,
              end: thisIndex,
              type: NamePartType.Secondary
            })
          }

          if (coverEnd < parts.length && parts[coverEnd].begin < i0) {
            afterParts[0] = {
              begin: i0,
              end: parts[coverEnd].end,
              type: NamePartType.Secondary
            }
          }

          parts = [
            ...beforeParts,
            {
              begin: thisIndex,
              end: i0,
              type: NamePartType.Highlight
            },
            ...afterParts
          ]
        }
      }

      return parts
    }

    const recursiveRender = (array: JSX.Element[]): JSX.Element => {
      if (array.length === 0) return <></>
      return (<>
        {array[0]}
        {recursiveRender(array.slice(1))}
      </>)
    }

    const highlightedName = (name: string): JSX.Element => {
      const parts = extractParts(name)
      const nameElements: JSX.Element[] = []

      let i = 0
      for (const part of parts) {
        if (part.begin !== i) {
          nameElements.push(<>{name.slice(i, part.begin)}</>)
        }

        nameElements.push(
          part.type === NamePartType.Highlight
            ? (
              <Typography.Text mark>
                {name.slice(part.begin, part.end)}
              </Typography.Text>
              )
            : (
              <Typography.Text type="secondary">
                {name.slice(part.begin, part.end)}
              </Typography.Text>
              )
        )

        i = part.end
      }
      if (name.length !== i) {
        nameElements.push(<>{name.slice(i)}</>)
      }

      return (
        <Typography.Paragraph ellipsis={{ rows: 2 }}>
          {recursiveRender(nameElements)}
        </Typography.Paragraph>
      )
    }

    const videoAction = (it: CatalogList[0]): MenuItem => (
      {
        label: (
          <>
            <div className={styles.menuItem}>
              <Badge
                count={it.likes}
                className={it.likes >= 0 ? styles.positiveLikes : styles.negativeLikes}
              />
              <div className={styles.videoName}>
                {highlightedName(it.name)}
              </div>
            </div>
            <div className={styles.preview}>
              <Image
                src={`/ax/saam/api/preview/${encodeURIComponent(it.id)}`}
                alt={`video preview ${it.id}`}
                fill
                sizes="160px"
              />
              <Link
                href={{
                  pathname: '/display/[id]',
                  query: { id: it.id }
                }}
                prefetch={false}
                passHref legacyBehavior
              >
                <Button
                  type="text"
                  size="large"
                  target="_blank"
                  onClick={(e) => e.stopPropagation()}
                >
                  <CircleRightUp strokeWidth={4} />
                </Button>
              </Link>
            </div>
          </>
        ),
        key: it.id
      }
    )

    const allActions = [uploadAction]
    allActions.unshift(...(
      catalogList.flatMap(it => (
        it.id === UploadActionKey
          ? [] // don't allow UploadActionKey as video key
          : [videoAction(it)]
      )) ?? []
    ))

    return allActions
  }, [catalogList, highlight, t])

  useEffect(() => {
    startTransition(() => setHighlight(query.trim()))
  }, [query])

  const menuItemSelected = useCallback(({ key: menuItemKey }) => {
    closeHandler()
    void router.push(
      menuItemKey === UploadActionKey
        ? {
            pathname: '/upload'
          }
        : {
            pathname: '/display/[id]',
            query: { id: menuItemKey }
          }
    )
  }, [])

  return (
    <>
      <Modal
        open={open}
        title={
          <Input
            placeholder={t('🔎 Change the channel') ?? undefined}
            size='large'
            bordered={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        }
        footer={null}
        onCancel={(e) => {
          if (Array.from(e.currentTarget.classList).includes('ant-modal-close')) {
            // clicked on the X button
            if (query !== '') {
              setQuery('')
              return
            }
          }
          closeHandler()
        }}
        className={styles.modal}
        width={400}
      >
        {
          firstLoading
            ? <Skeleton active title={false} paragraph={{ rows: 4 }} />
            : (
              <Spin spinning={loading} delay={200}>
                <Menu
                  items={menuData}
                  selectedKeys={
                    currentCatalogId != null ? [currentCatalogId] : undefined
                  }
                  onClick={menuItemSelected}
                />
              </Spin>
              )
        }
      </Modal>

      {
        themeHue != null && (
          <style>{`
              .ant-menu-light:not(.ant-menu-horizontal) .ant-menu-item-selected {
                background-color: hsl(${themeHue} 100% 97%);
              }
              :where([data-theme=dark]) .ant-menu-light:not(.ant-menu-horizontal) .ant-menu-item-selected {
                background-color: hsl(${themeHue} 42% 19%);
              }
            `}</style>
        )
      }
    </>
  )
}

export default ChannelMenu
