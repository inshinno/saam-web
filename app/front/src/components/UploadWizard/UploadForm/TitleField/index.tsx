import React, { useMemo } from 'react'

import { Form, Input, type InputProps } from 'antd'

const TitleField: React.FC<InputProps> = (props) => {
  const videoFileValue = Form.useWatch('file')
  const namePlaceholder = useMemo(() => {
    const n = videoFileValue?.name
    return n != null && n !== '' ? n : undefined
  }, [videoFileValue])

  return (
    <Input
      maxLength={70}
      placeholder={namePlaceholder}
      {...props}
    />
  )
}

export default TitleField
