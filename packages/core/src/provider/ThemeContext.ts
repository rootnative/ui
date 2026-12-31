import * as React from 'react'
import type { BaseTheme } from '../theme/types'
import { defaultTheme } from './defaultTheme'

export const ThemeContext = React.createContext<BaseTheme>(defaultTheme)
