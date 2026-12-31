import { useIconResolver } from '@rootnative/core'
import {
  useAnimation,
  useColorCascade,
  useGesture,
  useInterpolatedStyle,
  useTransform,
} from '@rootnative/inertia'
import {
  Animated,
  interpolate,
  useAnimatedStyle,
} from '@rootnative/inertia/reanimated'
import {
  renderIcon,
  resolveLogicalKey,
  transformOrigin,
} from '@rootnative/utils'
import { useCallback, useId, useMemo, useRef, useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import type { NativeSyntheticEvent, TargetedEvent } from 'react-native'
import { pointerEvents } from '../internal/pointerEvents'
import type { TextInputInstance } from '../internal/rn-types'
import { startTextAlignStyle } from '../internal/startTextAlign'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import {
  counterGapStyle,
  createStyles,
  iconMarginStyle,
  labelPositions,
} from './styles'
import type { TextFieldProps } from './types'

// react-native-web forwards both of these to the DOM, but RN's
// `TextInputProps` declares neither — native has no equivalent for either, so
// upstream never added them. Augmenting locally keeps them typed at the call
// site, the same way Slider augments `onKeyDown`.
declare module 'react-native' {
  interface TextInputProps {
    'aria-invalid'?: boolean
    'aria-describedby'?: string
  }
}

const ICON_SIZE = 24
// 12dp icon inset + 24dp icon + 16dp gap
const ICON_WITH_GAP = 12 + 24 + 16

export function TextField({
  value,
  onChangeText,
  label,
  placeholder,
  variant = 'filled',
  supportingText,
  errorText,
  error = false,
  disabled = false,
  leadingIcon,
  trailingIcon,
  onTrailingIconPress,
  trailingIconAccessibilityLabel,
  showCharacterCounter,
  multiline = false,
  onFocus,
  onBlur,
  style,
  containerColor,
  contentColor,
  inputStyle,
  maxLength,
  cursorColor,
  selectionColor,
  ref,
  accessibilityLabel,
  'aria-label': ariaLabel,
  accessibilityHint,
  accessibilityState,
  ...textInputProps
}: TextFieldProps) {
  const theme = useMaterialTheme()
  const iconResolver = useIconResolver()
  const isDisabled = Boolean(disabled)
  const isError = Boolean(error) || Boolean(errorText)
  const isFilled = variant === 'filled'
  const hasLeadingIcon = Boolean(leadingIcon)
  const isTrailingIconInteractive = onTrailingIconPress !== undefined
  // Stable across renders and unique per field, which is what
  // `aria-describedby` needs to point at the supporting-text node.
  const supportingTextId = `${useId()}-supporting`

  const { colors, styles } = useMemo(
    () => createStyles(theme, variant),
    [theme, variant],
  )

  const [isFocused, setIsFocused] = useState(false)
  const [internalValue, setInternalValue] = useState(
    () => value ?? textInputProps.defaultValue ?? '',
  )
  const inputRef = useRef<TextInputInstance>(null)
  const setInputRef = useCallback(
    (node: TextInputInstance | null) => {
      inputRef.current = node
      if (typeof ref === 'function') ref(node)
      else if (ref) ref.current = node
    },
    [ref],
  )

  const isControlled = value !== undefined
  const currentValue = isControlled ? value : internalValue
  const hasValue = currentValue !== ''
  const isLabelFloated = isFocused || hasValue

  // Label/focus/error ride 'state-focus' (M3 short4, 200 ms, standard
  // curve); hover rides 'state-hover' (short3, 150 ms). The 200 ms choice is
  // deliberate: 150 ms left only ~9 frames at 60 fps and one dropped frame
  // on iOS was enough to read as choppy — 200 ms (~12 frames) gives the
  // curve room to breathe.
  //
  // `focused` raises for ANY focus modality (tapping into a text field must
  // show the focus indicator — no focus-visible gating here). The gesture
  // handlers are split across two hosts: hover goes to the outer Pressable,
  // focus/blur are invoked from the TextInput's own events below.
  const { focused, hovered, handlers } = useGesture({
    hovered: 'state-hover',
    focused: 'state-focus',
    focusVisible: 'state-focus',
    pressed: 'state-press',
  } as const)
  const errored = useAnimation(isError ? 1 : 0, 'state-focus')
  // Mirror of hasValue on the UI thread so labelProgress can be derived
  // entirely without waiting on a JS-thread effect to fire.
  const hasValueProgress = useAnimation(hasValue ? 1 : 0, 'state-focus')
  // 0 = resting (label large, centered), 1 = floated (label small, top).
  // Derived on the UI thread so it starts moving the same frame `focused`
  // does — no one-frame skew between the color/border and position animations.
  // The 'worklet' directive is load-bearing (and inertia's documented
  // contract): without it the transformer's closure hides
  // `focused`/`hasValueProgress` from Reanimated's dependency tracking and
  // the float only refreshes on re-render.
  const labelProgress = useTransform(() => {
    'worklet'
    return Math.max(focused.value, hasValueProgress.value)
  })

  // Label is rendered at bodySmall and scaled up to bodyLarge when at rest.
  const restingScale =
    theme.typography.bodyLarge.fontSize / theme.typography.bodySmall.fontSize

  const restingTop = isFilled
    ? labelPositions.filledRestingTop
    : labelPositions.outlinedRestingTop
  const floatedTop = isFilled
    ? labelPositions.filledFloatedTop
    : labelPositions.outlinedFloatedTop
  // Static top is the floated position; translateY shifts it down to resting.
  const restingOffset = restingTop - floatedTop

  const labelRestColor = colors.labelColor
  const labelFocusColor = colors.focusedLabelColor
  const labelErrorColor = colors.errorLabelColor
  const borderRestColor = colors.borderColor
  const borderFocusColor = colors.focusedBorderColor
  const borderErrorColor = colors.errorBorderColor
  const borderHoverColor = colors.hoveredBorderColor
  const hoverOpacity = theme.stateLayer.hoveredOpacity

  // Transform on the wrapper View — keeps the layer transform off of Text
  // composition so iOS doesn't have to re-rasterise glyphs while scaling.
  const animatedLabelTransformStyle = useInterpolatedStyle(labelProgress, {
    translateY: [restingOffset, 0],
    scale: [restingScale, 1],
  })

  // Color on the inner Animated.Text. Priority cascade rest → error → focus
  // (later layers win at equal progress) — focus wins when both are active,
  // matching the prior style-array precedence.
  const animatedLabelColorStyle = useColorCascade(
    labelRestColor,
    [
      { progress: errored, color: labelErrorColor },
      { progress: focused, color: labelFocusColor },
    ],
    { key: 'color' },
  )

  // Filled active indicator: 1 dp resting → 2 dp focus or error, color
  // crossfade. Colour is a rest → hover → error → focus cascade; the 1 → 2 dp
  // height is a plain numeric interpolate kept in its own worklet (a mixed
  // numeric+colour cascade doesn't collapse into `useColorCascade`).
  const animatedIndicatorColorStyle = useColorCascade(borderRestColor, [
    { progress: hovered, color: borderHoverColor },
    { progress: errored, color: borderErrorColor },
    { progress: focused, color: borderFocusColor },
  ])
  const animatedIndicatorHeightStyle = useAnimatedStyle(() => {
    'worklet'
    const focusedHeight = interpolate(focused.value, [0, 1], [1, 2])
    return { height: interpolate(errored.value, [0, 1], [focusedHeight, 2]) }
  })

  // Outlined border drawn as an absolute overlay so its width can animate
  // 1 → 2 dp without ever moving the container's padding box. The label and
  // input keep their static positions; nothing snaps on focus/blur.
  // Colour is a rest → hover → error → focus cascade (later states win); the
  // 1 → 2 dp width is a plain numeric interpolate in its own worklet.
  // MD3 hover keeps the 1 dp width — only focus/error thicken to 2 dp.
  const animatedBorderColorStyle = useColorCascade(
    borderRestColor,
    [
      { progress: hovered, color: borderHoverColor },
      { progress: errored, color: borderErrorColor },
      { progress: focused, color: borderFocusColor },
    ],
    { key: 'borderColor' },
  )
  const animatedBorderWidthStyle = useAnimatedStyle(() => {
    'worklet'
    const focusedWidth = interpolate(focused.value, [0, 1], [1, 2])
    return {
      borderWidth: interpolate(errored.value, [0, 1], [focusedWidth, 2]),
    }
  })

  const animatedHoverLayerStyle = useInterpolatedStyle(hovered, {
    opacity: [0, hoverOpacity],
  })

  // Label start: 16dp container padding + leading icon space (12dp inset + 24dp + 16dp gap)
  const labelStart =
    theme.spacing.md + (hasLeadingIcon ? ICON_WITH_GAP - theme.spacing.md : 0)
  const labelStaticTop = floatedTop

  const handleChangeText = useCallback(
    (text: string) => {
      if (!isControlled) setInternalValue(text)
      onChangeText?.(text)
    },
    [isControlled, onChangeText],
  )

  const handleFocus = useCallback(
    (event: NativeSyntheticEvent<TargetedEvent>) => {
      if (isDisabled) return
      setIsFocused(true)
      handlers.onFocus()
      onFocus?.(event)
    },
    [isDisabled, onFocus, handlers],
  )

  const handleBlur = useCallback(
    (event: NativeSyntheticEvent<TargetedEvent>) => {
      setIsFocused(false)
      handlers.onBlur()
      onBlur?.(event)
    },
    [onBlur, handlers],
  )

  // Filled: drives the on-surface 8% hover state layer.
  // Outlined: drives the outline's rest → on-surface hover color shift.
  const handleHoverIn = useCallback(() => {
    if (!isDisabled) handlers.onHoverIn()
  }, [isDisabled, handlers])

  const handleContainerPress = useCallback(() => {
    if (!isDisabled) inputRef.current?.focus()
  }, [isDisabled])

  // MD3 error state only recolors the TRAILING icon — the leading icon stays
  // onSurfaceVariant.
  const leadingIconColor = isDisabled
    ? colors.disabledIconColor
    : (contentColor ?? colors.iconColor)
  const trailingIconColor = isDisabled
    ? colors.disabledIconColor
    : isError
      ? colors.errorIconColor
      : (contentColor ?? colors.iconColor)

  // MD3 caret/selection defaults to primary (error when in error state);
  // explicit consumer values passed via TextInput props win.
  const defaultCaretColor = isError ? theme.colors.error : theme.colors.primary
  const resolvedCursorColor = cursorColor ?? defaultCaretColor
  const resolvedSelectionColor = selectionColor ?? defaultCaretColor

  const containerColorOverride = useMemo(
    () =>
      containerColor && !isDisabled
        ? { backgroundColor: containerColor }
        : undefined,
    [containerColor, isDisabled],
  )

  const containerStyleArr = useMemo(
    () => [
      styles.container,
      isDisabled ? styles.containerDisabled : undefined,
      containerColorOverride,
    ],
    [styles, isDisabled, containerColorOverride],
  )

  const borderLayerDisabledOverride = useMemo(
    () =>
      !isFilled && isDisabled
        ? { borderColor: colors.disabledBorderColor, borderWidth: 1 }
        : undefined,
    [isFilled, isDisabled, colors.disabledBorderColor],
  )

  const borderLayerStyleArr = useMemo(
    () => [
      styles.borderLayer,
      animatedBorderColorStyle,
      animatedBorderWidthStyle,
      borderLayerDisabledOverride,
    ],
    [
      styles,
      animatedBorderColorStyle,
      animatedBorderWidthStyle,
      borderLayerDisabledOverride,
    ],
  )

  const indicatorStyleArr = useMemo(
    () => [
      styles.indicator,
      animatedIndicatorColorStyle,
      animatedIndicatorHeightStyle,
      isDisabled ? styles.indicatorDisabled : undefined,
    ],
    [
      styles,
      animatedIndicatorColorStyle,
      animatedIndicatorHeightStyle,
      isDisabled,
    ],
  )

  const hoverLayerStyleArr = useMemo(
    () => [styles.hoverLayer, animatedHoverLayerStyle],
    [styles.hoverLayer, animatedHoverLayerStyle],
  )

  // Keys and the origin resolved on each render, not in a memo, so the
  // one-sided styles follow a runtime change of the document `dir` on the web.
  const startKey = resolveLogicalKey('start')
  const marginStartKey = resolveLogicalKey('marginStart')
  const marginEndKey = resolveLogicalKey('marginEnd')
  const labelOrigin = transformOrigin('top')
  const labelStaticPos = useMemo(
    () => ({
      top: labelStaticTop,
      [startKey]: labelStart,
      transformOrigin: labelOrigin,
    }),
    [labelStaticTop, startKey, labelStart, labelOrigin],
  )
  const leadingIconStyle = useMemo(
    () => [
      styles.leadingIcon,
      iconMarginStyle(theme, 'leading', marginStartKey, marginEndKey),
    ],
    [styles.leadingIcon, theme, marginStartKey, marginEndKey],
  )
  const trailingIconStyle = useMemo(
    () => [
      styles.trailingIcon,
      iconMarginStyle(theme, 'trailing', marginStartKey, marginEndKey),
    ],
    [styles.trailingIcon, theme, marginStartKey, marginEndKey],
  )

  const labelDisabledColor = useMemo(
    () => (isDisabled ? { color: colors.disabledLabelColor } : undefined),
    [isDisabled, colors.disabledLabelColor],
  )

  const labelWrapperStyleArr = useMemo(
    () => [
      styles.labelWrapper,
      labelStaticPos,
      variant === 'outlined' && isLabelFloated
        ? styles.labelWrapperNotch
        : undefined,
      animatedLabelTransformStyle,
    ],
    [
      styles,
      labelStaticPos,
      variant,
      isLabelFloated,
      animatedLabelTransformStyle,
    ],
  )

  const labelTextStyleArr = useMemo(
    () => [styles.labelText, animatedLabelColorStyle, labelDisabledColor],
    [styles, animatedLabelColorStyle, labelDisabledColor],
  )

  const inputWrapperStyleArr = useMemo(
    () => [
      styles.inputWrapper,
      label ? styles.inputWrapperWithLabel : undefined,
    ],
    [styles, label],
  )

  const inputContentColor = useMemo(
    () => (contentColor && !isDisabled ? { color: contentColor } : undefined),
    [contentColor, isDisabled],
  )

  const startAlign = startTextAlignStyle()
  const inputStyleArr = useMemo(
    () => [
      styles.input,
      startAlign,
      isDisabled ? styles.inputDisabled : undefined,
      inputContentColor,
      inputStyle,
    ],
    [styles, startAlign, isDisabled, inputContentColor, inputStyle],
  )

  const supportingTextStyleArr = useMemo(
    () => [
      styles.supportingText,
      isError ? styles.errorSupportingText : undefined,
      isDisabled ? styles.disabledSupportingText : undefined,
    ],
    [styles, isError, isDisabled],
  )

  const characterCounterStyleArr = useMemo(
    () => [
      styles.characterCounter,
      counterGapStyle(theme, marginStartKey),
      isError ? styles.errorSupportingText : undefined,
      isDisabled ? styles.disabledSupportingText : undefined,
    ],
    [styles, theme, marginStartKey, isError, isDisabled],
  )

  const rootStyle = useMemo(() => [styles.root, style], [styles, style])

  const displaySupportingText = isError ? errorText : supportingText
  // Counter needs a maxLength to be meaningful; defaults to shown when one
  // is set, hidden entirely otherwise.
  const showCounter = maxLength !== undefined && (showCharacterCounter ?? true)

  return (
    <View style={rootStyle}>
      <Pressable
        onPress={handleContainerPress}
        onHoverIn={handleHoverIn}
        onHoverOut={handlers.onHoverOut}
        disabled={isDisabled}
        accessible={false}
        focusable={false}
        // `focusable={false}` is the native half. On web it does nothing:
        // react-native-web 0.21 renders `tabindex="0"` on an enabled
        // `Pressable` and keeps it with `accessible={false}` *and*
        // `focusable={false}` both set. Without `tabIndex={-1}` every field
        // costs the keyboard two stops — this wrapper and then the input —
        // and the first one only forwards focus to the second. The wrapper
        // exists to widen the press target and to catch hover, not to be
        // reached. `Tooltip` blocks the same stop the same way.
        tabIndex={-1}
        style={styles.pressableReset}
      >
        <Animated.View style={containerStyleArr}>
          {isFilled ? (
            <Animated.View style={[hoverLayerStyleArr, pointerEvents.none]} />
          ) : null}

          {leadingIcon ? (
            <View aria-hidden style={leadingIconStyle}>
              {renderIcon(
                leadingIcon,
                { size: ICON_SIZE, color: leadingIconColor },
                iconResolver,
              )}
            </View>
          ) : null}

          <View style={inputWrapperStyleArr}>
            <TextInput
              ref={setInputRef}
              {...textInputProps}
              value={value}
              onChangeText={handleChangeText}
              maxLength={maxLength}
              cursorColor={resolvedCursorColor}
              selectionColor={resolvedSelectionColor}
              editable={!isDisabled}
              onFocus={handleFocus}
              onBlur={handleBlur}
              placeholder={
                !isDisabled && (isLabelFloated || !label)
                  ? placeholder
                  : undefined
              }
              placeholderTextColor={colors.placeholderColor}
              multiline={multiline}
              style={inputStyleArr}
              // The visible label is the default name. A consumer label wins,
              // which is what a field with no visible label needs.
              accessibilityLabel={
                accessibilityLabel ?? ariaLabel ?? (label || undefined)
              }
              // Both spellings here, unlike the Pressable-based components:
              // TextInput does not normalize `aria-*` into
              // `accessibilityState` the way View/Pressable do, so dropping
              // the nested object would lose the state on native — while
              // react-native-web 0.21 only reads the ARIA one.
              aria-disabled={isDisabled}
              accessibilityState={{
                ...accessibilityState,
                disabled: isDisabled,
              }}
              // Supporting text — the error message when there is one — is
              // rendered as a sibling, so nothing connects it to the input
              // unless it's spelled out. Web reads the association off
              // `aria-describedby`; native has no equivalent and takes the
              // text as a hint instead.
              accessibilityHint={accessibilityHint ?? displaySupportingText}
              aria-describedby={
                displaySupportingText ? supportingTextId : undefined
              }
              // Web-only: react-native-web maps this to `aria-invalid`, which
              // is what makes a screen reader announce the field as invalid.
              // The visual error treatment is the theme's job either way.
              aria-invalid={isError || undefined}
            />
          </View>

          {trailingIcon ? (
            <Pressable
              onPress={onTrailingIconPress}
              disabled={isDisabled || !isTrailingIconInteractive}
              // A trailing icon with no press handler is decoration, not a
              // control. Announcing it as a disabled, unnamed button is noise,
              // so it leaves the accessibility tree entirely — the field's own
              // label already carries the meaning.
              aria-hidden={!isTrailingIconInteractive || undefined}
              accessibilityRole={
                isTrailingIconInteractive ? 'button' : undefined
              }
              accessibilityLabel={trailingIconAccessibilityLabel}
              hitSlop={12}
              style={styles.trailingIconPressable}
            >
              <View aria-hidden style={trailingIconStyle}>
                {renderIcon(
                  trailingIcon,
                  { size: ICON_SIZE, color: trailingIconColor },
                  iconResolver,
                )}
              </View>
            </Pressable>
          ) : null}

          {!isFilled ? (
            <Animated.View style={[borderLayerStyleArr, pointerEvents.none]} />
          ) : null}

          {label ? (
            <Animated.View style={[labelWrapperStyleArr, pointerEvents.none]}>
              <Animated.Text numberOfLines={1} style={labelTextStyleArr}>
                {label}
              </Animated.Text>
            </Animated.View>
          ) : null}

          {isFilled ? <Animated.View style={indicatorStyleArr} /> : null}
        </Animated.View>
      </Pressable>

      {displaySupportingText || showCounter ? (
        <View style={styles.supportingTextRow}>
          <Text id={supportingTextId} style={supportingTextStyleArr}>
            {displaySupportingText ?? ''}
          </Text>
          {showCounter ? (
            <Text style={characterCounterStyleArr}>
              {`${currentValue.length}/${maxLength}`}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}
