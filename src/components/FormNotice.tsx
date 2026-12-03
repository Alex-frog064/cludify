import { AlertCircle, CheckCircle2, Info } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { LocalizedText as Text } from './LocalizedText';
import { colors, createThemedStyles, radii, spacing } from '../theme';

type Props = { message: string; tone?: 'error' | 'success' | 'info' };

export function FormNotice({ message, tone = 'error' }: Props) {
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'info' ? Info : AlertCircle;
  const color = tone === 'success' ? colors.green : tone === 'info' ? colors.teal : colors.error;
  return (
    <View
      accessibilityLiveRegion={tone === 'error' ? 'assertive' : 'polite'}
      accessibilityRole={tone === 'error' ? 'alert' : 'text'}
      style={[styles.notice, { backgroundColor: `${color}14`, borderColor: `${color}40` }]}
    >
      <Icon color={color} size={18} strokeWidth={2} />
      <Text style={[styles.message, { color }]}>{message}</Text>
    </View>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  notice: {
    alignItems: 'flex-start',
    borderRadius: radii.input,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.sm,
    padding: spacing.sm,
  },
  message: { flex: 1, fontSize: 13, lineHeight: 19 },
}));
