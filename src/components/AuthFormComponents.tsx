import { useEffect, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type LayoutChangeEvent,
  type TextInputProps,
} from 'react-native';
import { CircleAlert, CircleCheck, Eye, EyeOff, LockKeyhole } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { LocalizedText as Text } from './LocalizedText';
import { AppButton } from './AppButton';
import { colors, createThemedStyles, radii, spacing } from '../theme';
import { translateText } from '../i18n';
import { useAppSettings } from '../context/AppSettingsContext';

type AppInputProps = Omit<TextInputProps, 'style'> & {
  label: string;
  icon?: LucideIcon;
  error?: string;
  hint?: string;
  valid?: boolean;
  required?: boolean;
  inverse?: boolean;
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
  rightAccessory?: ReactNode;
  onFieldLayout?: (event: LayoutChangeEvent) => void;
};

export function AppInput({
  label,
  icon: Icon,
  error,
  hint,
  valid = false,
  required = true,
  inverse = false,
  inputRef,
  rightAccessory,
  onFieldLayout,
  placeholder,
  onFocus,
  onBlur,
  ...inputProps
}: AppInputProps) {
  const { language } = useAppSettings();
  const [focused, setFocused] = useState(false);
  const [focusValue] = useState(() => new Animated.Value(0));
  const borderColor = focusValue.interpolate({
    inputRange: [0, 1],
    outputRange: [error ? colors.error : colors.border, error ? colors.error : colors.primary],
  });

  useEffect(() => {
    Animated.timing(focusValue, {
      toValue: focused ? 1 : 0,
      duration: 150,
      useNativeDriver: false,
    }).start();
  }, [focusValue, focused]);

  return (
    <View onLayout={onFieldLayout} style={styles.group}>
      <Text style={[styles.label, inverse && styles.inverseLabel]}>
        {label}{required ? ' *' : ''}
      </Text>
      <Animated.View style={[styles.inputShell, inverse && styles.inverseShell, { borderColor }]}>
        {Icon ? <Icon color={error ? colors.error : colors.textSecondary} size={19} strokeWidth={1.9} /> : null}
        <TextInput
          {...inputProps}
          accessibilityHint={inputProps.accessibilityHint ?? (required ? 'Campo obligatorio' : undefined)}
          accessibilityLabel={inputProps.accessibilityLabel ?? label}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          placeholder={placeholder ? translateText(placeholder, language) : undefined}
          placeholderTextColor={colors.textSecondary}
          ref={inputRef}
          style={[styles.input, inverse && styles.inverseInput]}
        />
        {rightAccessory}
        {!rightAccessory && valid && !error ? <CircleCheck color={colors.success} size={18} /> : null}
      </Animated.View>
      {error ? <ErrorText message={error} /> : hint && !error ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

type PasswordInputProps = Omit<AppInputProps, 'icon' | 'secureTextEntry' | 'rightAccessory'>;

export function PasswordInput(props: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  return (
    <AppInput
      {...props}
      icon={LockKeyhole}
      rightAccessory={(
        <Pressable
          accessibilityHint={visible ? 'Oculta el contenido de la contraseña' : 'Muestra el contenido de la contraseña'}
          accessibilityLabel={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => setVisible((current) => !current)}
          style={styles.visibilityButton}
        >
          {visible
            ? <EyeOff color={colors.textSecondary} size={19} />
            : <Eye color={colors.textSecondary} size={19} />}
        </Pressable>
      )}
      secureTextEntry={!visible}
    />
  );
}

export function ErrorText({ message }: { message: string }) {
  const [opacity] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
  }, [message, opacity]);

  return (
    <Animated.View accessibilityLiveRegion="polite" style={[styles.errorRow, { opacity }]}>
      <CircleAlert color={colors.error} size={15} />
      <Text accessibilityRole="alert" style={styles.errorText}>{message}</Text>
    </Animated.View>
  );
}

const passwordRules = [
  { key: 'length', label: 'Al menos 8 caracteres', test: (password: string) => password.length >= 8 },
  { key: 'uppercase', label: 'Una letra mayúscula', test: (password: string) => /[A-ZÁÉÍÓÚÜÑ]/.test(password) },
  { key: 'number', label: 'Un número', test: (password: string) => /\d/.test(password) },
];

export function PasswordStrength({ password }: { password: string }) {
  const completeCount = passwordRules.filter((rule) => rule.test(password)).length;
  const strength = completeCount === 3 ? 'Fuerte' : completeCount === 2 ? 'Media' : 'Básica';
  return (
    <View accessibilityLabel={`Fortaleza de contraseña: ${strength}`} style={styles.strength}>
      <View style={styles.strengthHeader}>
        <Text style={styles.strengthLabel}>Fortaleza</Text>
        <Text style={[styles.strengthValue, completeCount === 3 && styles.strengthStrong]}>{strength}</Text>
      </View>
      <View style={styles.strengthBars}>
        {passwordRules.map((rule, index) => (
          <View
            key={rule.key}
            style={[
              styles.strengthBar,
              completeCount > index && styles.strengthBarActive,
              completeCount === 3 && styles.strengthBarStrong,
            ]}
          />
        ))}
      </View>
      <View style={styles.ruleList}>
        {passwordRules.map((rule) => {
          const met = rule.test(password);
          return (
            <View key={rule.key} style={styles.rule}>
              <CircleCheck color={met ? colors.success : colors.textDisabled} size={15} />
              <Text style={[styles.ruleText, met && styles.ruleTextMet]}>{rule.label}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export function AuthBanner({ message }: { message: string }) {
  return (
    <View accessibilityLiveRegion="assertive" accessibilityRole="alert" style={styles.banner}>
      <CircleAlert color={colors.error} size={18} />
      <Text style={styles.bannerText}>{message}</Text>
    </View>
  );
}

type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
};

export function PrimaryButton({ label, onPress, loading = false, disabled = false }: PrimaryButtonProps) {
  return (
    <AppButton
      disabled={disabled}
      label={label}
      loading={loading}
      onPress={onPress}
      style={styles.primaryButton}
      labelStyle={styles.primaryButtonText}
    />
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  group: { marginBottom: 13 },
  label: { color: colors.textPrimary, fontSize: 13, fontWeight: '700', marginBottom: 7 },
  inverseLabel: { color: colors.white },
  inputShell: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.input,
    borderWidth: 1.4,
    flexDirection: 'row',
    minHeight: 52,
    paddingHorizontal: 13,
  },
  inverseShell: { backgroundColor: '#F7F9FC' },
  input: { color: colors.textPrimary, flex: 1, fontSize: 15, minHeight: 50, paddingHorizontal: 10, paddingVertical: 10 },
  inverseInput: { color: '#10233D' },
  visibilityButton: { alignItems: 'center', height: 42, justifyContent: 'center', width: 38 },
  errorRow: { alignItems: 'center', flexDirection: 'row', gap: 6, marginTop: 5 },
  errorText: { color: colors.error, flex: 1, fontSize: 12, lineHeight: 17 },
  hint: { color: colors.textSecondary, fontSize: 12, lineHeight: 17, marginTop: 5 },
  strength: { backgroundColor: colors.surface, borderRadius: 12, marginBottom: 14, marginTop: -4, padding: 12 },
  strengthHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  strengthLabel: { color: colors.textPrimary, fontSize: 12, fontWeight: '700' },
  strengthValue: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
  strengthStrong: { color: colors.success },
  strengthBars: { flexDirection: 'row', gap: 5, marginTop: 8 },
  strengthBar: { backgroundColor: colors.border, borderRadius: 3, flex: 1, height: 4 },
  strengthBarActive: { backgroundColor: colors.warning },
  strengthBarStrong: { backgroundColor: colors.success },
  ruleList: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: 9 },
  rule: { alignItems: 'center', flexDirection: 'row', gap: 5 },
  ruleText: { color: colors.textSecondary, fontSize: 11 },
  ruleTextMet: { color: colors.success },
  banner: { alignItems: 'flex-start', backgroundColor: '#FEF0EF', borderColor: '#F4CDCA', borderRadius: 12, borderWidth: 1, flexDirection: 'row', gap: 9, marginBottom: 12, paddingHorizontal: 12, paddingVertical: 10 },
  bannerText: { color: '#8E2B25', flex: 1, fontSize: 13, lineHeight: 19 },
  primaryButton: { borderRadius: 14, marginTop: 7, minHeight: 54 },
  primaryButtonText: { fontSize: 15 },
}));
