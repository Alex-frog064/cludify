import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, FileText, HelpCircle, Phone, ShieldCheck } from 'lucide-react-native';
import { colors, createThemedStyles } from '../theme';

type SupportItemKey = 'terms' | 'privacy' | 'emergency' | 'help';
type Props = {
  onOpenTerms: () => void;
  onOpenPrivacy: () => void;
  onOpenEmergency: () => void;
  onOpenHelp: () => void;
};

export function ProfileSupportSection({
  onOpenTerms,
  onOpenPrivacy,
  onOpenEmergency,
  onOpenHelp,
}: Props) {
  const items = [
    { key: 'terms' as const, title: 'Términos y Condiciones', subtitle: 'Consulta el documento vigente', icon: FileText, color: colors.primary },
    { key: 'privacy' as const, title: 'Aviso de Privacidad', subtitle: 'Datos personales y derechos ARCO', icon: ShieldCheck, color: colors.primary },
    { key: 'emergency' as const, title: 'Números de Emergencia', subtitle: 'Mérida, Yucatán y México', icon: Phone, color: colors.error },
    { key: 'help' as const, title: 'Ayuda y Soporte', subtitle: 'Orientación sobre el uso de Cludify', icon: HelpCircle, color: colors.textSecondary },
  ];
  const handlers: Record<SupportItemKey, () => void> = {
    terms: onOpenTerms,
    privacy: onOpenPrivacy,
    emergency: onOpenEmergency,
    help: onOpenHelp,
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Soporte y Cuenta</Text>
      <View style={styles.card}>
        {items.map(({ key, title, subtitle, icon: Icon, color }, index) => (
          <Pressable
            accessibilityRole="button"
            key={key}
            onPress={handlers[key]}
            style={({ pressed }) => [
              styles.row,
              index === items.length - 1 && styles.lastRow,
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.icon, { backgroundColor: key === 'emergency' ? '#FFF0ED' : '#EAF1FA' }]}>
              <Icon color={color} size={19} strokeWidth={1.9} />
            </View>
            <View style={styles.copy}>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.subtitle}>{subtitle}</Text>
            </View>
            <ChevronRight color={colors.textSecondary} size={19} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  container: { marginTop: 16 },
  heading: { color: colors.textSecondary, fontSize: 12, fontWeight: '700', marginBottom: 8 },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 16, borderWidth: 1, paddingHorizontal: 12 },
  row: { alignItems: 'center', borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: 'row', minHeight: 68, paddingVertical: 9 },
  lastRow: { borderBottomWidth: 0 },
  icon: { alignItems: 'center', borderRadius: 11, height: 39, justifyContent: 'center', width: 39 },
  copy: { flex: 1, marginHorizontal: 11 },
  title: { color: colors.textPrimary, fontSize: 14, fontWeight: '600' },
  subtitle: { color: colors.textSecondary, fontSize: 12, lineHeight: 17, marginTop: 3 },
  pressed: { opacity: 0.72 },
}));
