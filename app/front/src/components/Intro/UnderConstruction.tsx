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
    {' 🛠️ Under Construction 🛠️ '}
    {' [ '}
    {(
      <>
        <Link
          prefetch={false}
          href={{
            pathname: '/display/[id]',
            query: { id: 0 }
          }}
        >
          {' 💮 '}
        </Link>
        <Link
          prefetch={false}
          href={{
            pathname: '/display/[id]',
            query: { id: 1 }
          }}
        >
          {' 👑 '}
        </Link>
        <Link
          prefetch={false}
          href={{
            pathname: '/display/[id]',
            query: { id: 2 }
          }}
        >
          {' 🚉 '}
        </Link>
        <Link
          prefetch={false}
          href={{
            pathname: '/display/[id]',
            query: { id: 3 }
          }}
        >
          {' 🥮 '}
        </Link>
        <Link
          prefetch={false}
          href={{
            pathname: '/display/[id]',
            query: { id: 5 }
          }}
        >
          {' 🏰 '}
        </Link>
      </>
    )}
    {' ] '}
    <Text keyboard>
      {'F12'}
    </Text>
    {' // '}
  </Text>
)

export default UnderConstruction
