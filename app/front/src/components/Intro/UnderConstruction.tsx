import React from 'react'

import { Typography } from 'antd'
import Link from 'next/link'

const { Text } = Typography

const UnderConstruction: React.FC = () => (
  <Text
    mark
    onClick={(e) => e != null && (e.currentTarget.style.display = 'none')}
    lang="en"
    style={{ textTransform: 'uppercase' }}
  >
    {' // '}
    {' Under Construction '}
    <Link
      shallow
      href={{
        pathname: '/display/[id]',
        query: { id: 1 }
      }}
    >
      {' [ test👑 ] '}
    </Link>
    {' // '}
  </Text>
)

export default UnderConstruction
