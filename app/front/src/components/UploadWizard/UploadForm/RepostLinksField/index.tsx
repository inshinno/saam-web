import React from 'react'

import { Button, Form, Input, Space } from 'antd'
import { AddWeb, DeleteOne, HamburgerButton } from '@icon-park/react'
import { DragDropContext, Draggable } from 'react-beautiful-dnd'
import { type FormListProps } from 'antd/es/form'
import { useTranslation } from 'next-i18next'

import { StrictModeDroppable as Droppable } from './StrictModeDroppable'

import styles from './index.module.scss'

type RepostLinksFieldProps = Omit<FormListProps, 'children'>

const RepostLinksField: React.FC<RepostLinksFieldProps> = (props) => {
  const { t } = useTranslation('upload')

  return (
    <Form.List {...props}>
      {(fields, { add, remove, move }, { errors }) => (
        <>
          <DragDropContext
            onDragEnd={(result) => {
              if (result.destination != null) {
                move(result.source.index, result.destination.index)
              }
            }}
          >
            <Droppable droppableId="drop-original-url" direction="vertical">
              {(provided, snapshot) => (
                <div
                  {...provided.droppableProps}
                  ref={provided.innerRef}
                  style={snapshot.isDraggingOver ? { opacity: '.5' } : undefined}
                >
                  {fields.map((field, index) => (
                    <Draggable key={field.key} draggableId={`${field.key}`} index={index}>
                      {(provided) => (
                        <div
                          {...provided.draggableProps}
                          ref={provided.innerRef}
                        >
                          <Form.Item
                            {...field}
                            className={styles.originalURLItem}
                            rules={[
                              {
                                required: true,
                                whitespace: true,
                                message: t('Excess blank field, delete this field if not required.') ?? undefined
                              },
                              {
                                type: 'url',
                                message: t('Invalid web address.') ?? undefined
                              }
                            ]}
                          >
                            <Space>
                              <div
                                {...provided.dragHandleProps}
                                className={styles.dragHandle}
                              >
                                <Input
                                  addonBefore={
                                    fields.length > 1
                                      ? <HamburgerButton />
                                      : undefined
                                  }
                                />
                              </div>
                              <Button
                                type="text"
                                size="small"
                                onClick={() => { remove(field.name) }}
                                className={styles.dynamicDeleteButton}
                                title={t('Delete item') ?? undefined}
                              >
                                <DeleteOne />
                              </Button>
                            </Space>
                          </Form.Item>
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
          <Form.ErrorList errors={errors} />
          <Button
            type="dashed"
            onClick={() => { add() }}
            icon={<AddWeb className="anticon" />}
            disabled={fields.length >= 5}
          >
            {t('Add item')}
          </Button>
        </>
      )}
    </Form.List>

  )
}

export default RepostLinksField
