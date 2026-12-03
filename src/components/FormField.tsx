import { StyleSheet, View, type TextInputProps, type StyleProp, type TextStyle } from 'react-native';
import { LocalizedText as Text, LocalizedTextInput } from './LocalizedText';
import { colors, createThemedStyles, radii, spacing } from '../theme';

type Props = Omit<TextInputProps, 'style'> & {
  label: string;
  error?: string;
  hint?: string;
  inputStyle?: StyleProp<TextStyle>;
  lightLabel?: boolean;
};

export function FormField({
  label,
  error,
  hint,
  inputStyle,
  lightLabel = false,
  ...inputProps
}: Props) {
  return (
    <View style={styles.group}>
      <Text style={[styles.label, lightLabel && styles.lightLabel]}>{label}</Text>
      <LocalizedTextInput
        {...inputProps}
        accessibilityLabel={inputProps.accessibilityLabel ?? label}
        accessibilityState={{ disabled: inputProps.editable === false }}
        placeholderTextColor={colors.muted}
        style={[styles.input, error && styles.inputError, inputStyle]}
      />
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>{error}</Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  group: { marginBottom: spacing.sm },
  label: { color: colors.ink, fontSize: 13, fontWeight: '600', marginBottom: 6 },
  lightLabel: { color: colors.white },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: radii.input,
    borderWidth: 1,
    color: colors.ink,
    minHeight: 48,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  inputError: { borderColor: colors.error },
  error: { color: colors.error, fontSize: 12, lineHeight: 17, marginTop: 5 },
  hint: { color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 5 },
}));
