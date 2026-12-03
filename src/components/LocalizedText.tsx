import { Children, type ReactNode } from 'react';
import {
  StyleSheet,
  Text as NativeText,
  TextInput as NativeTextInput,
  type TextInputProps,
  type TextProps,
  type TextStyle,
} from 'react-native';
import { useAppSettings } from '../context/AppSettingsContext';
import { translateText } from '../i18n';
import { typography } from '../theme';

export type AppTextVariant = 'body' | 'caption' | 'label' | 'section' | 'title';
type AppTextProps = TextProps & { variant?: AppTextVariant };

const variantStyles = StyleSheet.create({
  body: { fontSize: typography.fontSize.body, lineHeight: typography.lineHeight.body },
  caption: { fontSize: typography.fontSize.label, lineHeight: typography.lineHeight.compact },
  label: { fontSize: typography.fontSize.label, lineHeight: typography.lineHeight.compact },
  section: {
    fontFamily: typography.fontFamily.heading,
    fontSize: typography.fontSize.section,
    lineHeight: typography.lineHeight.section,
  },
  title: {
    fontFamily: typography.fontFamily.headingBold,
    fontSize: typography.fontSize.title,
    lineHeight: typography.lineHeight.title,
  },
});

function fontFamilyForWeight(weight: TextStyle['fontWeight'], variant?: AppTextVariant) {
  if (variant === 'title') return typography.fontFamily.headingBold;
  if (variant === 'section') return typography.fontFamily.heading;
  switch (String(weight ?? '400')) {
    case '500':
    case 'medium':
      return typography.fontFamily.medium;
    case '600':
    case 'semibold':
      return typography.fontFamily.semiBold;
    case '700':
    case '800':
    case '900':
    case 'bold':
      return typography.fontFamily.bold;
    default:
      return typography.fontFamily.body;
  }
}

function resolveTextStyle(style: TextProps['style'], variant?: AppTextVariant) {
  const flattened = StyleSheet.flatten(style) ?? {};
  const {
    fontFamily,
    fontSize: requestedFontSize,
    fontWeight,
    lineHeight: requestedLineHeight,
    ...remainingStyle
  } = flattened;
  const minimumFontSize = variant === 'caption' || variant === 'label'
    ? typography.fontSize.label
    : typography.fontSize.secondary;
  const fontSize = Math.max(requestedFontSize ?? typography.fontSize.body, minimumFontSize);

  return [
    variant ? variantStyles[variant] : undefined,
    remainingStyle,
    {
      fontFamily: fontFamily ?? fontFamilyForWeight(fontWeight, variant),
      fontSize,
      lineHeight: requestedLineHeight === undefined
        ? undefined
        : Math.max(requestedLineHeight, fontSize * 1.25),
    },
  ];
}

export function AppText({ children, maxFontSizeMultiplier, style, variant, ...props }: AppTextProps) {
  return (
    <NativeText
      {...props}
      allowFontScaling={props.allowFontScaling ?? true}
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? 1.3}
      style={resolveTextStyle(style, variant)}
    >
      {children}
    </NativeText>
  );
}

function localizeChildren(children: ReactNode, language: 'es' | 'en') {
  return Children.map(children, (child) =>
    typeof child === 'string' ? translateText(child, language) : child,
  );
}

export function LocalizedText({ children, accessibilityLabel, ...props }: AppTextProps) {
  const { language } = useAppSettings();
  return (
    <AppText
      {...props}
      accessibilityLabel={accessibilityLabel ? translateText(accessibilityLabel, language) : undefined}
    >
      {localizeChildren(children, language)}
    </AppText>
  );
}

export function LocalizedTextInput({
  accessibilityLabel,
  maxFontSizeMultiplier,
  placeholder,
  style,
  ...props
}: TextInputProps) {
  const { language } = useAppSettings();
  const flattened = StyleSheet.flatten(style) ?? {};
  const { fontFamily, fontSize: requestedFontSize, ...remainingStyle } = flattened;
  return (
    <NativeTextInput
      {...props}
      accessibilityLabel={accessibilityLabel ? translateText(accessibilityLabel, language) : undefined}
      allowFontScaling={props.allowFontScaling ?? true}
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? 1.3}
      placeholder={placeholder ? translateText(placeholder, language) : undefined}
      style={[
        remainingStyle,
        {
          fontFamily: fontFamily ?? typography.fontFamily.body,
          fontSize: Math.max(requestedFontSize ?? typography.fontSize.body, typography.fontSize.body),
        },
      ]}
    />
  );
}
