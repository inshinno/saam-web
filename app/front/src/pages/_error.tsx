import React from 'react'

const Error: React.FC = () => (
  <p style={{
    width: '100%',
    height: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center'
  }}>
    {
      'Application error: a client-side exception has occurred ' +
      '(see the browser console for more information).'
    }
  </p>
)

export default Error
