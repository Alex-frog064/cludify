import { useNetInfo } from '@react-native-community/netinfo';
import { WifiOff } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { LocalizedText as Text } from './LocalizedText';
import { colors, createThemedStyles, radii, spacing } from '../theme';

export function OfflineBanner() {
  const { isConnected, isInternetReachable } = useNetInfo();
  const offline = isConnected === false || isInternetReachable === false;
  if (!offline) return null;

  return (
    <View accessibilityLiveRegion="polite" accessibilityRole="alert" pointerEvents="none" style={styles.banner}>
      <WifiOff color={colors.warning} size={17} />
      <Text style={styles.message}>Sin conexión a internet. Algunas acciones podrían no estar disponibles.</Text>
    </View>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  banner: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: radii.card,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.xs,
    left: spacing.md,
    maxWidth: 520,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    position: 'absolute',
    right: spacing.md,
    top: spacing.xs,
    zIndex: 10,
  },
  message: { color: colors.ink, flex: 1, fontSize: 12, lineHeight: 17 },
}));
