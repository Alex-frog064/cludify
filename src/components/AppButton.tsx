import { ActivityIndicator, Pressable, StyleSheet, type PressableProps, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { LocalizedText as Text } from './LocalizedText';
import { colors, createThemedStyles, radii } from '../theme';
import { triggerSelectionHaptic } from '../utils/haptics';

type Props = {
  label: string;
  onPress: NonNullable<PressableProps['onPress']>;
  variant?: 'primary' | 'secondary' | 'destructive';
  disabled?: boolean;
  loading?: boolean;
  icon?: LucideIcon;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
};

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  icon: Icon,
  style,
  labelStyle,
}: Props) {
  const unavailable = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: unavailable, busy: loading }}
      disabled={unavailable}
      onPress={(event) => {
        triggerSelectionHaptic();
        onPress(event);
      }}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && styles.primary,
        variant === 'secondary' && styles.secondary,
        variant === 'destructive' && styles.destructive,
        unavailable && styles.disabled,
        pressed && !unavailable && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'secondary' ? colors.teal : colors.white} size="small" />
      ) : (
        <>
          {Icon ? <Icon color={variant === 'secondary' ? colors.teal : colors.white} size={18} strokeWidth={2.2} /> : null}
          <Text style={[styles.label, variant === 'secondary' && styles.secondaryLabel, labelStyle]}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  button: {
    alignItems: 'center',
    borderRadius: radii.button,
    flexDirection: 'row',
    gap: 9,
    justifyContent: 'center',
    minHeight: 50,
    paddingHorizontal: 18,
  },
  primary: { backgroundColor: colors.teal },
  secondary: { backgroundColor: colors.tealPale, borderColor: colors.line, borderWidth: 1 },
  destructive: { backgroundColor: colors.error },
  disabled: { opacity: 0.55 },
  pressed: { opacity: 0.86, transform: [{ scale: 0.99 }] },
  label: { color: colors.white, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  secondaryLabel: { color: colors.tealDark },
}));
