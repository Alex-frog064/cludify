import { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View, StyleSheet } from 'react-native';
import { BadgeCheck, CalendarDays, Heart, MapPin } from 'lucide-react-native';
import { LocalizedText as Text } from '../components/LocalizedText';
import { ProfileImage } from '../components/ProfileImage';
import { triggerSelectionHaptic } from '../utils/haptics';
import { Caregiver } from '../types';
import { colors , createThemedStyles} from '../theme';

type Props = {
  caregiver: Caregiver;
  onBack: () => void;
  onRequestCare: () => void;
  onMessage: () => void | Promise<void>;
  messageLoading?: boolean;
};

export function CaregiverProfileScreen({ caregiver, onBack, onRequestCare, onMessage, messageLoading }: Props) {
  const { width } = useWindowDimensions();
  const compactActions = width < 380;
  const [isFavorite, setIsFavorite] = useState(false);

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, width >= 720 && styles.contentWide]}
        showsVerticalScrollIndicator={false}
        style={styles.contentScroll}
      >
        <View style={styles.hero}>
          <Pressable accessibilityLabel="Volver" onPress={onBack} style={styles.backButton}>
            <Text style={styles.backText}>{"<"}</Text>
          </Pressable>
          <Pressable
            accessibilityLabel={isFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}
            accessibilityRole="button"
            accessibilityState={{ selected: isFavorite }}
            onPress={() => {
              triggerSelectionHaptic();
              setIsFavorite((current) => !current);
            }}
            style={styles.favorite}
          >
            <Heart color={isFavorite ? colors.teal : colors.ink} fill={isFavorite ? colors.teal : 'transparent'} size={19} />
          </Pressable>
          <ProfileImage fallbackText={caregiver.name} uri={caregiver.image} style={styles.photo} />
          <Text style={styles.name}>{caregiver.name}</Text>
          <Text style={styles.title}>{caregiver.title}</Text>
          <View style={styles.locationLine}>
            <MapPin color={colors.muted} size={15} />
            <Text style={styles.location}>{caregiver.location} · a {caregiver.distance}</Text>
          </View>
        </View>

        <View style={styles.stats}>
          <Stat value={caregiver.rating} label={`${caregiver.reviews} reseñas`} />
          <View style={styles.divider} />
          <Stat value={`${caregiver.yearsExperience} años`} label="de experiencia" />
          <View style={styles.divider} />
          <Stat value={`${caregiver.families}`} label="familias cuidadas" />
        </View>

        <Section title="¿En qué puedo ayudarte?">
          <View style={styles.chips}>
            {caregiver.specialties.map((specialty) => (
              <Text key={specialty} style={styles.chip}>{specialty}</Text>
            ))}
          </View>
        </Section>

        <Section title="Sobre mí">
          <Text style={styles.body}>{caregiver.about}</Text>
          <View style={styles.verifiedLine}>
            <BadgeCheck color={colors.green} size={16} />
            <Text style={styles.verifiedText}>Identidad verificada</Text>
          </View>
        </Section>

        <Section title="Disponibilidad">
          <View style={styles.availabilityCard}>
            <CalendarDays color={colors.teal} size={19} />
            <View>
              <Text style={styles.availabilityTitle}>Consulta los horarios disponibles al solicitar el servicio.</Text>
            </View>
          </View>
        </Section>

        <Section title="Opiniones">
          <View style={styles.reviewCard}>
            <Text style={styles.reviewText}>
              Las opiniones verificadas aparecerán aquí cuando estén disponibles.
            </Text>
          </View>
        </Section>
      </ScrollView>

      <View style={[styles.bottom, compactActions && styles.bottomCompact]}>
        <View style={[styles.priceBlock, compactActions && styles.priceBlockCompact]}>
          <Text style={styles.price}>${caregiver.hourlyRate} <Text style={styles.priceUnit}>MXN / hora</Text></Text>
          <Text style={styles.bodySmall}>Sin cobro hasta confirmar</Text>
        </View>
        <Pressable onPress={onRequestCare} style={[styles.outlineButton, compactActions && styles.compactOutlineButton]}>
          <Text style={styles.outlineButtonText}>Solicitar cuidado</Text>
        </Pressable>
        <Pressable disabled={messageLoading} onPress={onMessage} style={[styles.requestButton, compactActions && styles.compactRequestButton]}>
          <Text style={styles.requestText}>{messageLoading ? 'Abriendo...' : 'Enviar mensaje'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  screen: { backgroundColor: colors.canvas, flex: 1 },
  contentScroll: { flex: 1 },
  content: { alignSelf: 'center', maxWidth: 840, paddingBottom: 18, width: '100%' },
  contentWide: { paddingBottom: 24 },
  hero: { alignItems: 'center', backgroundColor: colors.tealPale, paddingBottom: 23, paddingTop: 52 },
  backButton: { alignItems: 'center', backgroundColor: colors.surface, borderRadius: 20, height: 38, justifyContent: 'center', left: 18, position: 'absolute', top: 12, width: 38 },
  backText: { color: colors.ink, fontSize: 31, lineHeight: 34, marginTop: -4 },
  favorite: { alignItems: 'center', backgroundColor: colors.surface, borderRadius: 20, height: 38, justifyContent: 'center', position: 'absolute', right: 18, top: 12, width: 38 },
  photo: { backgroundColor: colors.surface, borderColor: colors.white, borderRadius: 48, borderWidth: 4, height: 96, width: 96 },
  name: { color: colors.ink, fontSize: 20, fontWeight: '800', marginTop: 11 },
  title: { color: colors.muted, fontSize: 12, marginTop: 3 },
  locationLine: { alignItems: 'center', flexDirection: 'row', gap: 4, marginTop: 8 },
  location: { color: colors.muted, fontSize: 11 },
  stats: { alignItems: 'center', backgroundColor: colors.surface, borderRadius: 15, flexDirection: 'row', justifyContent: 'space-around', marginHorizontal: 16, marginTop: -1, paddingVertical: 15 },
  stat: { alignItems: 'center', flex: 1 },
  statValue: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  statLabel: { color: colors.muted, fontSize: 9, marginTop: 4 },
  divider: { backgroundColor: colors.line, height: 28, width: 1 },
  section: { paddingHorizontal: 18, paddingTop: 20 },
  sectionTitle: { color: colors.tealDark, fontSize: 15, fontWeight: '800', marginBottom: 9 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { backgroundColor: colors.tealPale, borderRadius: 12, color: colors.tealDark, fontSize: 10, marginBottom: 7, marginRight: 6, overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 7 },
  body: { color: colors.muted, fontSize: 12, lineHeight: 19 },
  verifiedLine: { alignItems: 'center', flexDirection: 'row', marginTop: 11 },
  verifiedText: { color: colors.green, fontSize: 10, marginLeft: 6 },
  availabilityCard: { alignItems: 'center', backgroundColor: colors.tealPale, borderRadius: 13, flexDirection: 'row', padding: 12 },
  availabilityTitle: { color: colors.tealDark, fontSize: 11, fontWeight: '700' },
  bodySmall: { color: colors.muted, fontSize: 9, marginTop: 4 },
  reviewCard: { backgroundColor: colors.surface, borderRadius: 13, padding: 13 },
  reviewText: { color: colors.ink, fontSize: 11, fontStyle: 'italic', lineHeight: 17 },
  bottom: { alignItems: 'center', backgroundColor: colors.surface, borderTopColor: colors.line, borderTopWidth: 1, flexDirection: 'row', paddingHorizontal: 14, paddingVertical: 12 },
  bottomCompact: { flexWrap: 'wrap', rowGap: 8 },
  priceBlock: { flexShrink: 1 },
  priceBlockCompact: { flexBasis: '100%' },
  price: { color: colors.ink, fontSize: 15, fontWeight: '800' },
  priceUnit: { color: colors.muted, fontSize: 9, fontWeight: '400' },
  outlineButton: { borderColor: colors.muted, borderRadius: 20, borderWidth: 1, marginHorizontal: 8, paddingHorizontal: 12, paddingVertical: 12 },
  compactOutlineButton: { alignItems: 'center', flex: 1, marginHorizontal: 0, marginRight: 8, minWidth: 0 },
  outlineButtonText: { color: colors.muted, fontSize: 10, fontWeight: '800' },
  requestButton: { backgroundColor: colors.teal, borderRadius: 22, paddingHorizontal: 14, paddingVertical: 13 },
  compactRequestButton: { alignItems: 'center', flex: 1, minWidth: 0 },
  requestText: { color: colors.white, fontSize: 10, fontWeight: '800' },
}));
