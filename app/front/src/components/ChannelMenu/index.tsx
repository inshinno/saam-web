import React, { startTransition, useCallback, useEffect, useMemo, useState } from 'react'

import { CircleRightUp } from '@icon-park/react'
import { Badge, Button, Input, Menu, Modal, type ModalProps, Skeleton, Spin, Typography } from 'antd'
import { useTranslation } from 'next-i18next'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/router'
import InfiniteScroll from 'react-infinite-scroll-component'
import { type UrlObject } from 'url'

import clientCallApi from '../../service/fetch'
import { type CatalogList, matchHighlight } from '../../service/interface'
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

  const [mountModal, setMountModal] = useState(false)

  const [catalogList, setCatalogList] = useState<CatalogList>([])
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState<boolean>()
  const [firstLoading, setFirstLoading] = useState(true)

  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState('')

  const { t } = useTranslation('common')

  const { context: { messageApi } } = useAppContext()

  useEffect(() => {
    if (open) {
      setMountModal(true)
    } else {
      setTimeout(() => { setMountModal(false) }, 200) // HACK
    }
  }, [open])

  useEffect(() => {
    startTransition(() => {
      setFirstLoading(
        firstLoading => {
          if (open) {
            if (!firstLoading) {
              setLoading(true)
            }
            const newHighlight = query.trim()
            setHighlight(newHighlight)
            load([], newHighlight)
            return firstLoading
          } else {
            return true
          }
        }
      )
    })
  }, [open, query])

  const load = useCallback((prevList: CatalogList, query: string, afterId?: string) => {
    const queryParams: Record<string, string> = {}

    if (afterId != null) queryParams.afterId = afterId
    if (query !== '') queryParams.s = query

    clientCallApi('q', undefined, queryParams)
      .then(res => {
        setCatalogList(prevList.concat(...res.list))
        setHasMore(res.hasMore)
      })
      .catch((err: Error) => { messageApi.error(err.toString()) })
      .finally(() => {
        setLoading(false)
        setFirstLoading(false)
      })
  }, [])

  const uploadAction = useMemo(() => ({
    label: t('Video upload...'),
    key: UploadActionKey
  }), [t])

  const videoActions = useMemo(() => {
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

    const highlightedName = (name: string): JSX.Element => {
      const parts = extractParts(name)
      const nameElements: JSX.Element[] = []
      let key = 0

      let i = 0
      for (const part of parts) {
        if (part.begin !== i) {
          nameElements.push(
            <React.Fragment key={key++}>
              {name.slice(i, part.begin)}
            </React.Fragment>
          )
        }

        nameElements.push(
          part.type === NamePartType.Highlight
            ? (
              <Typography.Text mark key={key++}>
                {name.slice(part.begin, part.end)}
              </Typography.Text>
              )
            : (
              <Typography.Text type="secondary" key={key++}>
                {name.slice(part.begin, part.end)}
              </Typography.Text>
              )
        )

        i = part.end
      }
      if (name.length !== i) {
        nameElements.push(
          <React.Fragment key={key++}>
            {name.slice(i)}
          </React.Fragment>
        )
      }

      return (
        <Typography.Paragraph ellipsis={{ rows: 2 }}>
          {nameElements}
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
                  onClick={(e) => { e.stopPropagation() }}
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

    return catalogList.flatMap(it => (
      it.id === UploadActionKey
        ? [] // don't allow UploadActionKey as video key
        : [videoAction(it)]
    ))
  }, [catalogList, highlight, t])

  const onCancel: ModalProps['onCancel'] = (e) => {
    if (Array.from(e.currentTarget.classList).includes('ant-modal-close')) {
      // clicked on the X button
      if (query !== '') {
        setQuery('')
        return
      }
    }
    closeHandler()
  }

  const menuItemSelected = (url: UrlObject): void => {
    closeHandler()
    void router.push(url)
  }

  return (
    <>
      {mountModal && (
        <Modal
          open={open}
          title={
            <Input
              placeholder={t('🔎 Change the channel') ?? undefined}
              size='large'
              bordered={false}
              value={query}
              onChange={(e) => { setQuery(e.target.value) }}
            />
          }
          footer={null}
          onCancel={onCancel}
          className={styles.modal}
          width={400}
        >
          {
            firstLoading
              ? <Skeleton active title={false} paragraph={{ rows: 4 }} />
              : (
                <>
                  <Spin spinning={loading} delay={200}>
                    <div
                      id={styles.scroll}
                    >
                      <InfiniteScroll
                        dataLength={videoActions.length}
                        next={() => {
                          const afterId = catalogList[catalogList.length - 1]?.id
                          load(catalogList, query, afterId)
                        }}
                        hasMore={hasMore}
                        loader={<Skeleton active title={false} />}
                        scrollableTarget={styles.scroll}
                      >
                        <Menu
                          items={videoActions}
                          selectedKeys={
                            currentCatalogId != null ? [currentCatalogId] : undefined
                          }
                          onClick={({ key: menuItemKey }) => {
                            menuItemSelected({
                              pathname: '/display/[id]',
                              query: { id: menuItemKey }
                            })
                          }}
                        />
                      </InfiniteScroll>
                    </div>
                  </Spin>
                  <Menu
                    items={[uploadAction]}
                    selectedKeys={
                      currentCatalogId != null ? [currentCatalogId] : undefined
                    }
                    onClick={() => {
                      menuItemSelected({
                        pathname: '/upload'
                      })
                    }}
                  />
                </>
                )
          }
        </Modal>
      )}

      {themeHue != null && (
        <style>{`
          .ant-menu-light:not(.ant-menu-horizontal) .ant-menu-item-selected {
            background-color: hsl(${themeHue} 100% 97%);
          }
          :where([data-theme=dark]) .ant-menu-light:not(.ant-menu-horizontal) .ant-menu-item-selected {
            background-color: hsl(${themeHue} 42% 19%);
          }
        `}</style>
      )}
    </>
  )
}

export default ChannelMenu
