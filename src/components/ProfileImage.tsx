import { useState } from 'react';
import { Image } from 'expo-image';
import { UserRound } from 'lucide-react-native';
import { StyleSheet, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import { LocalizedText as Text } from './LocalizedText';
import { colors, createThemedStyles } from '../theme';

type Props = {
  uri?: string | null;
  label?: string;
  fallbackText?: string;
  contentFit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down';
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
};

export function ProfileImage({
  uri,
  label,
  fallbackText,
  contentFit = 'cover',
  style,
  imageStyle,
}: Props) {
  const [failedUri, setFailedUri] = useState<string | null>(null);

  const showFallback = !uri || failedUri === uri;
  return (
    <View accessible={false} style={[styles.container, style]}>
      <View style={styles.fallback}>
        {fallbackText ? (
          <Text style={styles.initial}>{fallbackText.trim().charAt(0).toUpperCase() || '?'}</Text>
        ) : (
          <UserRound color={colors.muted} size={22} />
        )}
      </View>
      {uri && !showFallback ? (
        <Image
          accessibilityLabel={label}
          contentFit={contentFit}
          onError={() => setFailedUri(uri)}
          source={{ uri }}
          style={[styles.image, imageStyle]}
        />
      ) : null}
    </View>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  container: { backgroundColor: colors.tealPale, overflow: 'hidden' },
  fallback: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  image: { height: '100%', width: '100%' },
  initial: { color: colors.tealDark, fontSize: 20, fontWeight: '700' },
}));
