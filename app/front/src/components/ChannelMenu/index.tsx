import React, { startTransition, useCallback, useEffect, useMemo, useState } from 'react'

import { Badge, Button, Input, Menu, message, Modal, Skeleton, Typography } from 'antd'
import { useRouter } from 'next/router'
import { useTranslation } from 'next-i18next'

import { CatalogList } from '../../service/responses'
import clientCallApi from '../../service/fetch'

import styles from './index.module.scss'
import Image from 'next/image'
import { CircleRightUp } from '@icon-park/react'
import Link from 'next/link'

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

  const [catalogList, setCatalogList] = useState<CatalogList>()
  const [loading, setLoading] = useState(false)

  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState('')

  const { t } = useTranslation('common')
  const [messageApi, messageSlot] = message.useMessage({ top: 75 })

  const openVideo = useCallback(({ key: catalogId }) => {
    closeHandler()
    void router.push({
      pathname: '/display/[id]',
      query: { id: catalogId }
    })
  }, [])

  const menuData = useMemo(() => {
    const matchHighlight = (name: string): number => (
      name.toLowerCase().indexOf(highlight.toLowerCase())
    )

    const uploadAction: MenuItem = {
      label: t('Upload new video...'),
      key: UploadActionKey
    }

    const highlightedName = (name: string): JSX.Element | string => {
      if (highlight.length === 0) return name

      const index = matchHighlight(name)
      if (index === -1) return name

      return (
        <>
          {name.slice(0, index)}
          <Typography.Text mark>
            {name.slice(index, index + highlight.length)}
          </Typography.Text>
          {name.slice(index + highlight.length)}
        </>
      )
    }

    const videoAction = (it: CatalogList[0]): [MenuItem] | [] => (
      highlight.length !== 0 && matchHighlight(it.name) === -1
        ? []
        : [{
            label: (
            <>
              <div className={styles.menuItem}>
                <Badge
                  count={it.likes}
                  className={it.likes > 0 ? styles.positiveLikes : styles.negativeLikes}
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
          }]
    )

    const allActions = [uploadAction]
    allActions.unshift(...(
      catalogList?.flatMap(it => (
        it.id === UploadActionKey
          ? [] // don't allow UploadActionKey as video key
          : videoAction(it)
      )) ?? []
    ))

    return allActions
  }, [catalogList, highlight, t])

  useEffect(() => {
    if (open) {
      setLoading(true)
      clientCallApi('q')
        .then(setCatalogList)
        .catch(err => messageApi.error(err.toString()))
        .finally(() => setLoading(false))
    }
  }, [open])

  useEffect(() => {
    startTransition(() => setHighlight(query.trim()))
  }, [query])

  return (
    <>
      <Modal
        open={open}
        title={
          <Input
            placeholder={t('🔍 Change the channel') ?? undefined}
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
            if (query.length !== 0) {
              setQuery('')
              return
            }
          }
          closeHandler()
        }}
        className={styles.modal}
        width={380}
      >
        {
          loading
            ? <Skeleton active title={false} paragraph={{ rows: 4 }} />
            : (
              <Menu
                items={menuData}
                selectedKeys={
                  currentCatalogId != null ? [currentCatalogId] : undefined
                }
                onClick={openVideo}
              />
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
      {messageSlot}
    </>
  )
}

export default ChannelMenu
