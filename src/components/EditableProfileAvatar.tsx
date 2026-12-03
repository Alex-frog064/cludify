import * as ImagePicker from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';
import { Image } from 'expo-image';
import { ActivityIndicator, Animated, Pressable, View, StyleSheet } from 'react-native';
import { LocalizedText as Text } from './LocalizedText';
import { Camera } from 'lucide-react-native';
import { secondaryColors , createThemedStyles} from '../theme';
import { useAppSettings } from '../context/AppSettingsContext';
import { showLocalizedAlert } from '../utils/localizedAlert';

type Props = {
  uri?: string;
  name: string;
  size: number;
  onChange: (uri: string) => void | Promise<void>;
  onBusyChange?: (busy: boolean) => void;
  colorOverrides?: {
    border: string;
    background: string;
    initial: string;
    cameraBackground: string;
    cameraForeground: string;
  };
};

export function EditableProfileAvatar({ uri, name, size, onChange, onBusyChange, colorOverrides }: Props) {
  const { language } = useAppSettings();
  const [scale] = useState(() => new Animated.Value(1));
  const [opacity] = useState(() => new Animated.Value(1));
  const [isBusy, setIsBusy] = useState(false);
  const operationInProgress = useRef(false);
  const isMounted = useRef(true);

  useEffect(() => {
    if (!uri) return;
    scale.setValue(0.94);
    opacity.setValue(0.65);
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, damping: 14, stiffness: 190, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
    ]).start();
  }, [opacity, scale, uri]);

  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  const pickPhoto = async (source: 'camera' | 'library') => {
    if (operationInProgress.current) return;
    operationInProgress.current = true;
    setIsBusy(true);
    onBusyChange?.(true);
    try {
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          if (isMounted.current) {
            showLocalizedAlert(
              language,
              'Permiso de cámara',
              permission.canAskAgain
                ? 'Permite el acceso a la cámara para tomar tu foto de perfil.'
                : 'Activa el permiso de cámara desde los ajustes del dispositivo.',
            );
          }
          return;
        }
      }

      const result = source === 'camera'
        ? await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.8 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });

      if (!result.canceled && result.assets?.[0]) await onChange(result.assets[0].uri);
    } catch (error) {
      if (isMounted.current) {
        showLocalizedAlert(
          language,
          'No se pudo seleccionar la foto',
          error instanceof Error ? error.message : 'Intenta de nuevo.',
        );
      }
    } finally {
      operationInProgress.current = false;
      if (isMounted.current) {
        setIsBusy(false);
        onBusyChange?.(false);
      }
    }
  };

  const askForPhoto = () => {
    if (operationInProgress.current) return;
    showLocalizedAlert(language, 'Foto de perfil', 'Elige cómo quieres agregar tu foto.', [
      { text: 'Tomar foto', onPress: () => { void pickPhoto('camera'); } },
      { text: 'Elegir de galería', onPress: () => { void pickPhoto('library'); } },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  return (
    <Pressable
      accessibilityHint="Elige una imagen de la galería o toma una foto nueva"
      accessibilityLabel="Cambiar foto de perfil"
      accessibilityRole="button"
      disabled={isBusy}
      onPress={askForPhoto}
      style={[
        styles.frame,
        isBusy && styles.busy,
        colorOverrides && { borderColor: colorOverrides.border },
        { borderRadius: size / 2, height: size, width: size },
      ]}
    >
      <Animated.View
        style={[
          styles.imageWrap,
          colorOverrides && { backgroundColor: colorOverrides.background },
          { borderRadius: size / 2, height: size - 8, opacity, transform: [{ scale }], width: size - 8 },
        ]}
      >
        {uri ? (
          <Image
            contentFit="cover"
            source={{ uri }}
            style={{ borderRadius: (size - 8) / 2, height: size - 8, width: size - 8 }}
          />
        ) : (
          <Text style={[styles.initial, colorOverrides && { color: colorOverrides.initial }, { fontSize: size * 0.37 }]}>
            {name.charAt(0).toUpperCase() || '?'}
          </Text>
        )}
      </Animated.View>
      <View
        style={[
          styles.cameraBadge,
          colorOverrides && { backgroundColor: colorOverrides.cameraBackground },
        ]}
      >
        {isBusy
          ? <ActivityIndicator color={colorOverrides?.cameraForeground ?? secondaryColors.white} size="small" />
          : <Camera color={colorOverrides?.cameraForeground ?? secondaryColors.white} size={21} strokeWidth={2} />}
      </View>
    </Pressable>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  frame: {
    alignItems: 'center',
    backgroundColor: secondaryColors.white,
    borderColor: secondaryColors.tealPale,
    borderWidth: 3,
    justifyContent: 'center',
  },
  imageWrap: {
    alignItems: 'center',
    backgroundColor: secondaryColors.highlightSoft,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initial: { color: secondaryColors.accent, fontWeight: '800' },
  cameraBadge: {
    alignItems: 'center',
    backgroundColor: secondaryColors.accent,
    borderColor: secondaryColors.white,
    borderRadius: 13,
    borderWidth: 2,
    bottom: -1,
    height: 26,
    justifyContent: 'center',
    position: 'absolute',
    right: -1,
    width: 26,
  },
  busy: { opacity: 0.7 },
}));
