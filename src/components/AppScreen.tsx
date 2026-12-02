import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationBar } from 'expo-navigation-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

type Props = {
  children: ReactNode;
  background?: ReactNode;
  backgroundColor?: string;
  contentStyle?: StyleProp<ViewStyle>;
  keyboardAware?: boolean;
  navigationBarStyle?: 'auto' | 'inverted' | 'light' | 'dark';
  statusBarStyle?: 'auto' | 'inverted' | 'light' | 'dark';
};

export function AppScreen({
  children,
  background,
  backgroundColor = colors.canvas,
  contentStyle,
  keyboardAware = false,
  navigationBarStyle = 'light',
  statusBarStyle = 'dark',
}: Props) {
  const insets = useSafeAreaInsets();
  const safeContent = (
    <View
      style={[
        styles.content,
        { paddingBottom: Math.max(insets.bottom, 16), paddingTop: insets.top },
        contentStyle,
      ]}
    >
      {children}
    </View>
  );

  return (
    <View style={[styles.root, { backgroundColor }]}>
      {background ? (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {background}
        </View>
      ) : null}
      <StatusBar style={statusBarStyle} />
      {Platform.OS === 'android' ? <NavigationBar style={navigationBarStyle} /> : null}
      {keyboardAware ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
          style={styles.keyboardAvoiding}
        >
          {safeContent}
        </KeyboardAvoidingView>
      ) : safeContent}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flex: 1 },
  keyboardAvoiding: { flex: 1 },
});
