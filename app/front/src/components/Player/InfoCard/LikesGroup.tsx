import React, { useState } from 'react'

import { Badge, Button, message } from 'antd'
import { DislikeTwo, Like } from '@icon-park/react'

import { CatalogPair } from '../../../service/responses'
import clientCallApi from '../../../service/fetch'

import styles from './index.module.scss'

interface LikesGroupProps {
  record: CatalogPair
}

const LikesGroup: React.FC<LikesGroupProps> = ({ record: { id, catalog } }) => {
  const [sessionLikes, setSessionLikes] = useState(0)
  const [loading, setLoading] = useState(false)

  const submitLikes = (n: number): void => {
    setLoading(true)
    clientCallApi('rate', id, { dr: (n - sessionLikes).toString() })
      .then(res => {
        catalog.likes = res.newLikes
        setSessionLikes(n)
      })
      .catch(err => message.error(err.toString()))
      .finally(() => setLoading(false))
  }

  return (
    <div className={styles.scoreGroup}>
      <Badge
        count={catalog.likes}
        className={catalog.likes > 0 ? styles.positiveLikes : styles.negativeLikes}
      />
      <Button
        shape="circle" size="small"
        icon={
          <Like theme={sessionLikes > 0 ? 'filled' : 'outline'} />
        }
        className={styles.like}
        loading={loading && { delay: 200 }}
        onClick={() => submitLikes(sessionLikes > 0 ? 0 : 1)}
      />
      <Button
        shape="circle" size="small"
        icon={
          <DislikeTwo theme={sessionLikes < 0 ? 'filled' : 'outline'} />
        }
        className={styles.dislike}
        loading={loading && { delay: 200 }}
        onClick={() => submitLikes(sessionLikes < 0 ? 0 : -1)}
      />
    </div>
  )
}

export default LikesGroup
