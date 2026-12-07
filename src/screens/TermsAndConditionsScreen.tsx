import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import {
  ArrowLeft,
  ArrowDown,
  Check,
  ChevronDown,
  ChevronUp,
  Clock3,
  FileCheck2,
  HeartHandshake,
  LockKeyhole,
  Phone,
  ShieldCheck,
  UserRoundCheck,
} from 'lucide-react-native';
import { EmergencyDirectoryModal } from '../components/EmergencyDirectoryModal';
import {
  LEGAL_SECTIONS,
  LEGAL_UPDATED_AT,
  TERMS_VERSION,
} from '../legal/termsContent';
import type { TermsConsentRecord } from '../hooks/useTermsConsent';
import { typography } from '../theme';

type Props = {
  mode: 'onboarding' | 'readonly';
  consent?: TermsConsentRecord | null;
  consentLoading?: boolean;
  initialSectionId?: string;
  onAccepted?: () => Promise<void>;
  onBack?: () => void;
  storageError?: string;
};

const summary = [
  { icon: HeartHandshake, text: 'Cludify conecta familias y cuidadores independientes; no presta el servicio de cuidado.' },
  { icon: UserRoundCheck, text: 'La verificación de perfiles es documental e informativa, no una garantía de seguridad o calidad.' },
  { icon: LockKeyhole, text: 'Comparte solo los datos necesarios. Puedes ejercer tus derechos ARCO con el responsable indicado en el aviso.' },
  { icon: ShieldCheck, text: 'Ante una emergencia médica o de seguridad, llama al 911; no dependas de la aplicación.' },
];

const updatedLabel = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
  .format(new Date(`${LEGAL_UPDATED_AT}T12:00:00Z`));

function formatAcceptedAt(value?: string) {
  if (!value || Number.isNaN(Date.parse(value))) return 'Fecha no disponible';
  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

export function TermsAndConditionsScreen({
  mode,
  consent,
  consentLoading = false,
  initialSectionId,
  onAccepted,
  onBack,
  storageError,
}: Props) {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    () => new Set(initialSectionId ? [initialSectionId] : []),
  );
  const [reviewedSections, setReviewedSections] = useState<Set<string>>(
    () => new Set(initialSectionId ? [initialSectionId] : []),
  );
  const [reachedEnd, setReachedEnd] = useState(false);
  const [termsChecked, setTermsChecked] = useState(false);
  const [emergencyChecked, setEmergencyChecked] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const visitedCount = reviewedSections.size;
  const readComplete = reachedEnd || visitedCount === LEGAL_SECTIONS.length;
  const progress = useMemo(
    () => Math.min(1, Math.max(visitedCount / LEGAL_SECTIONS.length, reachedEnd ? 1 : 0)),
    [reachedEnd, visitedCount],
  );
  const canAccept = mode === 'onboarding'
    && readComplete
    && termsChecked
    && emergencyChecked
    && !saving
    && !!onAccepted;

  const toggleSection = (sectionId: string) => {
    setReachedEnd(false);
    const opening = !expandedSections.has(sectionId);
    setExpandedSections((current) => {
      const next = new Set(current);
      if (next.has(sectionId)) next.delete(sectionId);
      else next.add(sectionId);
      return next;
    });
    if (opening) setReviewedSections((reviewed) => new Set(reviewed).add(sectionId));
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    if (contentOffset.y + layoutMeasurement.height >= contentSize.height - 32) setReachedEnd(true);
  };

  const accept = async () => {
    if (!canAccept) return;
    setSaving(true);
    setError('');
    try {
      await onAccepted?.();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo registrar la aceptación. Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  const call911 = async () => {
    try {
      await Linking.openURL('tel:911');
    } catch (cause) {
      Alert.alert('No se pudo iniciar la llamada', cause instanceof Error ? cause.message : 'Verifica que el dispositivo pueda realizar llamadas.');
    }
  };

  const renderCheckbox = (checked: boolean, label: string, onPress: () => void) => (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={onPress}
      style={styles.checkboxRow}
    >
      <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
        {checked && <Check color="#FFFFFF" size={17} strokeWidth={3} />}
      </View>
      <Text style={styles.checkboxLabel}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        onScroll={handleScroll}
        scrollEventThrottle={100}
        showsVerticalScrollIndicator
      >
        <View style={styles.topline}>
          {mode === 'readonly' && onBack ? (
            <Pressable accessibilityLabel="Volver a Perfil" accessibilityRole="button" onPress={onBack} style={styles.backButton}>
              <ArrowLeft color="#18385D" size={20} />
            </Pressable>
          ) : (
            <View style={styles.brandMark}><FileCheck2 color="#1557B0" size={20} /></View>
          )}
          <Text style={styles.brand}>{mode === 'readonly' ? 'DOCUMENTOS LEGALES' : 'CLUDIFY'}</Text>
          <View style={styles.complianceBadge}>
            <ShieldCheck color="#176B46" size={14} />
            <Text style={styles.complianceText}>CONSENTIMIENTO LEGAL</Text>
          </View>
        </View>

        <Text style={styles.kicker}>{mode === 'readonly' ? 'CENTRO DE INFORMACIÓN' : 'ANTES DE CONTINUAR'}</Text>
        <Text accessibilityRole="header" style={styles.title}>
          {mode === 'readonly' ? 'Términos y privacidad.' : 'Tu confianza empieza con claridad.'}
        </Text>
        <Text style={styles.intro}>
          {mode === 'readonly'
            ? 'Consulta el documento vigente y el registro local de aceptación de tu cuenta.'
            : 'Lee cómo funciona Cludify, qué responsabilidades asume cada persona y cómo cuidar tus datos.'}
        </Text>

        {mode === 'readonly' && (
          <View style={styles.consentStatus}>
            <View style={styles.statusIcon}><ShieldCheck color="#176B46" size={20} /></View>
            <View style={styles.statusCopy}>
              <Text style={styles.statusTitle}>
                {consentLoading ? 'Consultando registro' : consent?.accepted ? 'Aceptado' : storageError ? 'No disponible' : 'Sin registro local'}
              </Text>
              <Text style={styles.statusDetail}>
                {consentLoading
                  ? 'Verificando la aceptación guardada para esta cuenta…'
                  : consent
                  ? `Versión v${consent.version} · Aceptado el ${formatAcceptedAt(consent.acceptedAt)}`
                  : storageError
                    ? `No se pudo consultar el almacenamiento local: ${storageError}`
                    : 'No se encontró aceptación guardada para esta cuenta en este dispositivo.'}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.metaRow}>
          <Text style={styles.version}>Versión {TERMS_VERSION}</Text>
          <View style={styles.metaDot} />
          <Text style={styles.metaText}>Actualizado {updatedLabel}</Text>
          <View style={styles.metaDot} />
          <Clock3 color="#617187" size={14} />
          <Text style={styles.metaText}>6 min</Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryEyebrow}>EN RESUMEN</Text>
          <Text style={styles.summaryTitle}>Lo que debes saber en 30 segundos</Text>
          {summary.map(({ icon: Icon, text }, index) => (
            <View key={text} style={styles.summaryRow}>
              <View style={styles.summaryIcon}><Icon color="#1557B0" size={18} /></View>
              <Text style={styles.summaryText}>{text}</Text>
              {index < summary.length - 1 && <View style={styles.summaryDivider} />}
            </View>
          ))}
        </View>

        <View style={styles.emergencyCard}>
          <View style={styles.emergencyEyebrow}>
            <ShieldCheck color="#A32D27" size={16} />
            <Text style={styles.emergencyEyebrowText}>MÉRIDA · YUCATÁN · MÉXICO</Text>
          </View>
          <Text style={styles.emergencyTitle}>¿Emergencia médica o de seguridad?</Text>
          <Text style={styles.emergencyBody}>Llama inmediatamente al 911. No dependas de la aplicación ni esperes respuesta en el chat.</Text>
          <View style={styles.emergencyActions}>
            <Pressable accessibilityRole="button" onPress={() => void call911()} style={styles.callButton}>
              <Phone color="#FFFFFF" size={18} />
              <Text style={styles.callButtonText}>Llamar al 911</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => setEmergencyOpen(true)} style={styles.directoryButton}>
              <Text style={styles.directoryButtonText}>Ver directorio</Text>
              <ArrowDown color="#A32D27" size={16} />
            </Pressable>
          </View>
        </View>

        <View style={styles.sectionsHeader}>
          <View>
            <Text style={styles.sectionsTitle}>Términos y aviso de privacidad</Text>
            <Text style={styles.sectionsSubtitle}>
              {mode === 'onboarding'
                ? 'Abre cada sección o desplázate hasta el final para continuar.'
                : 'Abre cualquier sección para consultar su contenido.'}
            </Text>
          </View>
          {mode === 'onboarding' && (
            <Text style={styles.progressCount}>{readComplete ? 'Leído' : `${visitedCount}/${LEGAL_SECTIONS.length}`}</Text>
          )}
        </View>
        {mode === 'onboarding' && (
          <View
            accessibilityLabel={`Progreso de lectura: ${Math.round(progress * 100)} por ciento`}
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
            style={styles.progressTrack}
          >
            <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
          </View>
        )}

        <View style={styles.accordions}>
          {LEGAL_SECTIONS.map((section) => {
            const expanded = expandedSections.has(section.id);
            return (
              <View key={section.id} style={styles.sectionCard}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded }}
                  onPress={() => toggleSection(section.id)}
                  style={styles.sectionTrigger}
                >
                  <Text style={styles.sectionTitle}>{section.title}</Text>
                  {expanded ? <ChevronUp color="#617187" size={20} /> : <ChevronDown color="#617187" size={20} />}
                </Pressable>
                {expanded && (
                  <View style={styles.sectionBody}>
                    {section.paragraphs.map((paragraph, index) => (
                      <Text key={`${section.id}-${index}`} style={styles.paragraph}>{paragraph}</Text>
                    ))}
                    {section.id === 'emergency' && (
                      <Pressable accessibilityRole="button" onPress={() => setEmergencyOpen(true)} style={styles.inlineLink}>
                        <Text style={styles.inlineLinkText}>Abrir directorio de teléfonos</Text>
                      </Pressable>
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </View>
        {mode === 'onboarding' && !readComplete && (
          <Text style={styles.readHint}>Para avanzar, revisa las siete secciones o desplázate hasta el final del documento.</Text>
        )}
      </ScrollView>

      {mode === 'onboarding' ? (
        <View style={styles.consentPanel}>
          {storageError ? <Text style={styles.errorText}>No se pudo revisar el registro anterior: {storageError}</Text> : null}
          {renderCheckbox(
            termsChecked,
            'He leído y acepto los Términos y Condiciones y el Aviso de Privacidad.',
            () => setTermsChecked((value) => !value),
          )}
          {renderCheckbox(
            emergencyChecked,
            'Comprendo que Cludify es un medio de intermediación y que ante cualquier emergencia médica o de seguridad debo llamar al 911.',
            () => setEmergencyChecked((value) => !value),
          )}
          {!!error && <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text>}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canAccept }}
            disabled={!canAccept}
            onPress={() => void accept()}
            style={[styles.acceptButton, !canAccept && styles.acceptButtonDisabled]}
          >
            {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.acceptText}>Aceptar y continuar</Text>}
          </Pressable>
          <Text style={styles.legalFootnote}>Tu aceptación se guardará para esta cuenta con versión y fecha.</Text>
        </View>
      ) : (
        <View style={styles.readonlyFooter}>
          <Text style={styles.legalFootnote}>Documento vigente: v{TERMS_VERSION} · Actualizado {updatedLabel}.</Text>
        </View>
      )}
      <EmergencyDirectoryModal onClose={() => setEmergencyOpen(false)} visible={emergencyOpen} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: '#F6F8FB', flex: 1 },
  content: { alignSelf: 'center', maxWidth: 720, paddingBottom: 20, paddingHorizontal: 22, width: '100%' },
  topline: { alignItems: 'center', flexDirection: 'row', marginBottom: 29, marginTop: 10 },
  brandMark: { alignItems: 'center', backgroundColor: '#E8F1FE', borderRadius: 11, height: 38, justifyContent: 'center', width: 38 },
  backButton: { alignItems: 'center', backgroundColor: '#E8F1FE', borderRadius: 11, height: 38, justifyContent: 'center', width: 38 },
  brand: { color: '#18385D', fontFamily: typography.fontFamily.bold, fontSize: 13, letterSpacing: 1.1, marginLeft: 9 },
  complianceBadge: { alignItems: 'center', backgroundColor: '#EAF5EF', borderRadius: 20, flexDirection: 'row', gap: 5, marginLeft: 'auto', paddingHorizontal: 10, paddingVertical: 6 },
  complianceText: { color: '#176B46', fontFamily: typography.fontFamily.semiBold, fontSize: 10, letterSpacing: 0.3 },
  kicker: { color: '#1557B0', fontFamily: typography.fontFamily.bold, fontSize: 11, letterSpacing: 1.1, marginBottom: 9 },
  title: { color: '#132D4B', fontFamily: typography.fontFamily.headingBold, fontSize: 30, lineHeight: 38, maxWidth: 620 },
  intro: { color: '#506176', fontFamily: typography.fontFamily.body, fontSize: 16, lineHeight: 24, marginTop: 10, maxWidth: 620 },
  consentStatus: { alignItems: 'center', backgroundColor: '#F0F7F2', borderColor: '#D5E8D9', borderRadius: 14, borderWidth: 1, flexDirection: 'row', marginTop: 18, padding: 13 },
  statusIcon: { alignItems: 'center', backgroundColor: '#E0F0E4', borderRadius: 10, height: 40, justifyContent: 'center', width: 40 },
  statusCopy: { flex: 1, marginLeft: 11 },
  statusTitle: { color: '#176B46', fontFamily: typography.fontFamily.bold, fontSize: 15 },
  statusDetail: { color: '#405A4B', fontFamily: typography.fontFamily.body, fontSize: 12, lineHeight: 18, marginTop: 3 },
  metaRow: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 15 },
  version: { color: '#334960', fontFamily: typography.fontFamily.semiBold, fontSize: 12 },
  metaDot: { backgroundColor: '#AAB6C5', borderRadius: 3, height: 4, width: 4 },
  metaText: { color: '#617187', fontFamily: typography.fontFamily.body, fontSize: 12 },
  summaryCard: { backgroundColor: '#FFFFFF', borderColor: '#E2E8F0', borderRadius: 18, borderWidth: 1, marginTop: 23, paddingHorizontal: 17, paddingTop: 17 },
  summaryEyebrow: { color: '#1557B0', fontFamily: typography.fontFamily.bold, fontSize: 10, letterSpacing: 0.9 },
  summaryTitle: { color: '#142C4B', fontFamily: typography.fontFamily.heading, fontSize: 19, lineHeight: 26, marginBottom: 5, marginTop: 4 },
  summaryRow: { alignItems: 'center', flexDirection: 'row', minHeight: 61, paddingVertical: 10, position: 'relative' },
  summaryIcon: { alignItems: 'center', backgroundColor: '#EDF4FE', borderRadius: 10, height: 36, justifyContent: 'center', marginRight: 11, width: 36 },
  summaryText: { color: '#41546B', flex: 1, fontFamily: typography.fontFamily.body, fontSize: 13, lineHeight: 19 },
  summaryDivider: { backgroundColor: '#EEF1F5', bottom: 0, height: StyleSheet.hairlineWidth, left: 47, position: 'absolute', right: 0 },
  emergencyCard: { backgroundColor: '#FFF7F5', borderColor: '#F1D2CE', borderRadius: 18, borderWidth: 1, marginTop: 16, padding: 17 },
  emergencyEyebrow: { alignItems: 'center', flexDirection: 'row', gap: 7 },
  emergencyEyebrowText: { color: '#973A33', fontFamily: typography.fontFamily.bold, fontSize: 10, letterSpacing: 0.8 },
  emergencyTitle: { color: '#4C211E', fontFamily: typography.fontFamily.headingBold, fontSize: 19, lineHeight: 25, marginTop: 10 },
  emergencyBody: { color: '#643A36', fontFamily: typography.fontFamily.body, fontSize: 14, lineHeight: 21, marginTop: 5 },
  emergencyActions: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 13, marginTop: 14 },
  callButton: { alignItems: 'center', backgroundColor: '#A32D27', borderRadius: 11, flexDirection: 'row', gap: 8, minHeight: 46, paddingHorizontal: 15 },
  callButtonText: { color: '#FFFFFF', fontFamily: typography.fontFamily.bold, fontSize: 15 },
  directoryButton: { alignItems: 'center', flexDirection: 'row', gap: 5, minHeight: 44, paddingHorizontal: 4 },
  directoryButtonText: { color: '#8D302A', fontFamily: typography.fontFamily.semiBold, fontSize: 14 },
  sectionsHeader: { alignItems: 'flex-end', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10, marginTop: 28 },
  sectionsTitle: { color: '#142C4B', fontFamily: typography.fontFamily.heading, fontSize: 20, lineHeight: 27 },
  sectionsSubtitle: { color: '#617187', fontFamily: typography.fontFamily.body, fontSize: 13, lineHeight: 19, marginTop: 3, maxWidth: 280 },
  progressCount: { color: '#1557B0', fontFamily: typography.fontFamily.semiBold, fontSize: 12, marginBottom: 3, marginLeft: 12 },
  progressTrack: { backgroundColor: '#E1E8F1', borderRadius: 99, height: 5, overflow: 'hidden' },
  progressFill: { backgroundColor: '#2870C7', borderRadius: 99, height: 5 },
  accordions: { gap: 9, marginTop: 13 },
  sectionCard: { backgroundColor: '#FFFFFF', borderColor: '#DFE6EF', borderRadius: 13, borderWidth: 1, overflow: 'hidden' },
  sectionTrigger: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', minHeight: 59, paddingHorizontal: 14, paddingVertical: 10 },
  sectionTitle: { color: '#1C3551', flex: 1, fontFamily: typography.fontFamily.semiBold, fontSize: 14, lineHeight: 20, paddingRight: 12 },
  sectionBody: { borderTopColor: '#EDF1F5', borderTopWidth: 1, paddingHorizontal: 14, paddingBottom: 13, paddingTop: 12 },
  paragraph: { color: '#3E5066', fontFamily: typography.fontFamily.body, fontSize: 14, lineHeight: 22, marginBottom: 11 },
  inlineLink: { alignSelf: 'flex-start', minHeight: 40, justifyContent: 'center' },
  inlineLinkText: { color: '#1557B0', fontFamily: typography.fontFamily.semiBold, fontSize: 14, textDecorationLine: 'underline' },
  readHint: { color: '#617187', fontFamily: typography.fontFamily.body, fontSize: 12, lineHeight: 18, marginTop: 12 },
  consentPanel: { alignSelf: 'center', backgroundColor: '#FFFFFF', borderColor: '#E0E7F0', borderTopLeftRadius: 18, borderTopRightRadius: 18, borderWidth: 1, maxWidth: 720, paddingHorizontal: 18, paddingTop: 11, width: '100%' },
  readonlyFooter: { alignSelf: 'center', backgroundColor: '#FFFFFF', borderColor: '#E0E7F0', borderTopLeftRadius: 18, borderTopRightRadius: 18, borderWidth: 1, maxWidth: 720, paddingHorizontal: 18, paddingTop: 10, width: '100%' },
  checkboxRow: { alignItems: 'flex-start', flexDirection: 'row', minHeight: 45, paddingVertical: 6 },
  checkbox: { alignItems: 'center', backgroundColor: '#FFFFFF', borderColor: '#8797AA', borderRadius: 5, borderWidth: 1.5, height: 22, justifyContent: 'center', marginRight: 10, marginTop: 1, width: 22 },
  checkboxChecked: { backgroundColor: '#1557B0', borderColor: '#1557B0' },
  checkboxLabel: { color: '#334960', flex: 1, fontFamily: typography.fontFamily.body, fontSize: 13, lineHeight: 19 },
  acceptButton: { alignItems: 'center', backgroundColor: '#1557B0', borderRadius: 12, justifyContent: 'center', marginTop: 7, minHeight: 50 },
  acceptButtonDisabled: { backgroundColor: '#A7B7CC' },
  acceptText: { color: '#FFFFFF', fontFamily: typography.fontFamily.bold, fontSize: 16 },
  legalFootnote: { color: '#708096', fontFamily: typography.fontFamily.body, fontSize: 10, lineHeight: 15, paddingBottom: 7, paddingTop: 6, textAlign: 'center' },
  errorText: { color: '#A32D27', fontFamily: typography.fontFamily.medium, fontSize: 12, lineHeight: 17, marginBottom: 5 },
});
