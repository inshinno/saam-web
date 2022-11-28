import React, { useState } from 'react'

import { DeleteFive } from '@icon-park/react'
import { Button, Card, Divider, Popconfirm, Spin, Tooltip, Typography } from 'antd'
import { Trans, useTranslation } from 'next-i18next'
import Image from 'next/image'
import { useRouter } from 'next/router'

import clientCallApi from '../../../service/fetch'
import { CatalogPair } from '../../../service/interface'
import { useAppContext } from '../../AppContext'
import LikesGroup from './LikesGroup'
import RepostLinks from './RepostLinks'

import styles from './index.module.scss'

const { Paragraph, Text } = Typography

interface InfoCardProps {
  record: CatalogPair
}

const InfoCard: React.FC<InfoCardProps> = ({ record, record: { id, catalog } }) => {
  const [previewHeight, setPreviewHeight] = useState<number>()
  const [deleting, setDeleting] = useState(false)

  const router = useRouter()
  const { t } = useTranslation()

  const { context: { messageApi } } = useAppContext()

  const submitDelete = (): void => {
    setDeleting(true)
    clientCallApi('del', id)
      .then(async () => await router.push({ pathname: '/' }))
      .then(() => messageApi.success(t('Video deleted.', { ns: 'play' })))
      .catch(err => messageApi.error(err.toString()))
      .finally(() => setDeleting(false))
  }

  const onPreviewLoaded = (img: HTMLImageElement): void => {
    if (img.complete && img.currentSrc.startsWith('http')) {
      setPreviewHeight(Math.min(
        999, img.naturalHeight / img.naturalWidth * 300
      ))
    }
  }

  return (
    <Card
      className={styles.controls}
      style={{ width: 300 }}
      cover={
        <>
          <Spin spinning={previewHeight == null}>
            <Image
              alt="preview"
              src={`/ax/saam/api/preview/${encodeURIComponent(id)}`}
              width={300}
              height={previewHeight ?? 169}
              onLoadingComplete={onPreviewLoaded}
              priority
              style={{ display: 'block' }}
            />
          </Spin>
          <LikesGroup record={record} messageApi={messageApi} />
        </>
      }
    >
      <Card.Meta
        title={<div className={styles.cardTitle}>{catalog.name}</div>}
        description={
          <>
            {(catalog.notes != null) && (
              <>
                <Paragraph>{catalog.notes}</Paragraph>

                {catalog.original_url.length !== 0 && (
                  <Divider style={{ margin: '1em 0' }} />
                )}
              </>
            )}
            {catalog.original_url.length !== 0 && (
              <RepostLinks urlList={catalog.original_url} />
            )}
            <div className={styles.metadata}>
              <Text type="secondary">
                {
                  catalog.uploader != null
                    ? (
                      <Trans ns="play">
                        Uploaded by <Tooltip title={catalog.ip} placement="topLeft">
                          {{ uploader: catalog.uploader } as any}
                        </Tooltip> on {
                          { date: new Date(catalog.date) }
                        }
                      </Trans>
                      )
                    : (
                      <Trans ns="play">
                        Uploaded on {
                          { date: new Date(catalog.date) }
                        } from (<Tooltip
                          title={catalog.ip}
                          className={styles.addressText}
                          placement="topLeft"
                        >
                          address
                        </Tooltip>)
                      </Trans>
                      )
                }
              </Text>
              <Popconfirm
                key="delete"
                placement="topLeft"
                title={<Trans ns="play">Are you sure to delete this video?</Trans>}
                okText={<Trans ns="play">Delete</Trans>}
                onConfirm={submitDelete}
                arrowPointAtCenter
              >
                <Button
                  shape="circle"
                  type="dashed"
                  size="small"
                  danger
                  icon={<DeleteFive />}
                  loading={deleting}
                  className={styles.deleteBtn}
                />
              </Popconfirm>
            </div>
          </>
        }
      />
    </Card>
  )
}

export default InfoCard
