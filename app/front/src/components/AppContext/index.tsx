import React, { Dispatch, SetStateAction } from 'react'

interface AppContextProps {
  title: string | undefined
  topBarHeight: number
}

const AppContext = React.createContext<{
  0: AppContextProps
  1: Dispatch<SetStateAction<AppContextProps>>
} | null>(null)

export const EMPTY_APP_CONTEXT: AppContextProps = {
  title: undefined,
  topBarHeight: 0
}

export default AppContext
