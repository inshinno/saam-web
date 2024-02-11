import React, { useEffect, useState } from 'react'

import { DislikeTwo, Like } from '@icon-park/react'
import { Badge, Button } from 'antd'

import clientCallApi from '../../../service/fetch'
import { type CatalogPair } from '../../../service/interface'
import { type AppContextProps } from '../../AppContext'

import styles from './index.module.scss'

interface LikesGroupProps {
  record: CatalogPair
  messageApi: AppContextProps['messageApi']
}

const LikesGroup: React.FC<LikesGroupProps> = ({ record: { id, catalog }, messageApi }) => {
  const [sessionLikes, setSessionLikes] = useState(0)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setSessionLikes(0)
  }, [id])

  const submitLikes = (n: number): void => {
    setLoading(true)
    clientCallApi('rate', id, { dr: (n - sessionLikes).toString() })
      .then(res => {
        catalog.likes = res.newLikes
        setSessionLikes(n)
      })
      .catch((err: Error) => { messageApi.error(err.toString()) })
      .finally(() => { setLoading(false) })
  }

  return (
    <div className={styles.scoreGroup}>
      <Badge
        count={catalog.likes}
        className={catalog.likes >= 0 ? styles.positiveLikes : styles.negativeLikes}
      />
      <Button
        shape="circle" size="small"
        icon={
          <Like theme={sessionLikes > 0 ? 'filled' : 'outline'} />
        }
        className={styles.like}
        loading={loading && { delay: 200 }}
        onClick={() => { submitLikes(sessionLikes > 0 ? 0 : 1) }}
      />
      <Button
        shape="circle" size="small"
        icon={
          <DislikeTwo theme={sessionLikes < 0 ? 'filled' : 'outline'} />
        }
        className={styles.dislike}
        loading={loading && { delay: 200 }}
        onClick={() => { submitLikes(sessionLikes < 0 ? 0 : -1) }}
      />
    </div>
  )
}

export default LikesGroup
