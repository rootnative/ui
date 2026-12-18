import type { ComponentRef, Ref } from 'react'
import type { ScrollView, TextInput, View } from 'react-native'

// React Native 0.88 exports `ViewInstance` and the other instance types, and
// 0.86 doesn't. The ref type of each component gives the same type in both.
export type ViewInstance = ComponentRef<typeof View>
export type TextInputInstance = ComponentRef<typeof TextInput>
export type ScrollViewInstance = ComponentRef<typeof ScrollView>
export type ViewRef = Ref<ViewInstance>
