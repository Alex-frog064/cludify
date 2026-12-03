import { useEffect, useRef, useState } from 'react';
import { Image } from 'expo-image';
import { z } from 'zod';
import { KeyboardAvoidingView, KeyboardTypeOptions, Pressable, Platform, ScrollView, useWindowDimensions, View, StyleSheet } from 'react-native';
import { LocalizedText as Text } from '../components/LocalizedText';
import { AppButton } from '../components/AppButton';
import { FormField } from '../components/FormField';
import { FormNotice } from '../components/FormNotice';
import * as ImagePicker from 'expo-image-picker';
import { colors , createThemedStyles} from '../theme';
import { getCurrentServiceLocation } from '../utils/currentServiceLocation';
import { CaregiverAvailability, Coordinates, UserAccount } from '../types';
import { useAppSettings } from '../context/AppSettingsContext';
import { showLocalizedAlert } from '../utils/localizedAlert';
import { triggerSelectionHaptic } from '../utils/haptics';

type Props = {
  account: UserAccount;
  onCancel: () => void;
  onComplete: (user: UserAccount) => Promise<void> | void;
};

type Draft = {
  identificationNumber: string;
  rfc: string;
  professionalTitle: string;
  serviceLocation: string;
  serviceCoordinates?: Coordinates;
  description: string;
  yearsExperience: string;
  hourlyRate: string;
  specialties: string[];
  availability: CaregiverAvailability;
};

const days = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const specialtyOptions = [
  'Compañía',
  'Movilidad',
  'Alzheimer',
  'Apoyo en higiene',
  'Medicamentos',
  'Preparación de alimentos',
];

const identitySchema = z.object({
  identificationNumber: z.string().regex(/^\d{7,8}$/, 'La cédula debe tener entre 7 y 8 dígitos.'),
  rfc: z.string().regex(/^[A-Za-z0-9]{12,13}$/, 'El RFC debe tener entre 12 y 13 caracteres alfanuméricos.'),
  professionalTitle: z.string().trim().min(1, 'Ingresa tu título profesional.'),
  serviceLocation: z.string().trim().min(1, 'Ingresa tu zona de servicio.'),
});

const experienceSchema = z.object({
  description: z.string().trim().min(1, 'Cuéntanos un poco sobre tu experiencia.'),
  yearsExperience: z.string().regex(/^\d+$/, 'Ingresa años de experiencia válidos.'),
  hourlyRate: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Ingresa una tarifa válida.').refine((value) => Number(value) > 0, 'La tarifa debe ser mayor que cero.'),
  specialties: z.array(z.string()).min(1, 'Selecciona al menos una especialidad.'),
});

const availabilitySchema = z.object({
  days: z.array(z.string()).min(1, 'Selecciona al menos un día de disponibilidad.'),
  startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Ingresa un horario válido, por ejemplo de 08:00 a 17:00.'),
  endTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Ingresa un horario válido, por ejemplo de 08:00 a 17:00.'),
}).superRefine(({ startTime, endTime }, context) => {
  const toMinutes = (value: string) => {
    const [hours, minutes] = value.split(':').map(Number);
    return hours * 60 + minutes;
  };
  if (toMinutes(startTime) >= toMinutes(endTime)) {
    context.addIssue({ code: 'custom', message: 'La hora de fin debe ser posterior a la de inicio.', path: ['endTime'] });
  }
});

export function CaregiverOnboardingScreen({ account, onCancel, onComplete }: Props) {
  const { language } = useAppSettings();
  const { width } = useWindowDimensions();
  const compactFields = width < 390;
  const isMounted = useRef(true);
  const [step, setStep] = useState(account.caregiverSetupDraft ? 1 : 0);
  const [photoUri, setPhotoUri] = useState<string | undefined>();
  const [error, setError] = useState('');
  const [isLocating, setIsLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [draft, setDraft] = useState<Draft>({
    identificationNumber: account.caregiverSetupDraft?.identificationNumber ?? '',
    rfc: account.caregiverSetupDraft?.rfc ?? '',
    professionalTitle: account.caregiverSetupDraft?.professionalTitle ?? '',
    serviceLocation: account.caregiverSetupDraft?.serviceLocation ?? '',
    serviceCoordinates: account.caregiverSetupDraft?.serviceCoordinates,
    description: '',
    yearsExperience: '',
    hourlyRate: '',
    specialties: [],
    availability: { days: [], startTime: '08:00', endTime: '17:00' },
  });

  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  const update = (values: Partial<Draft>) => setDraft((current) => ({ ...current, ...values }));

  const pickPhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (isMounted.current && !result.canceled && result.assets[0]) {
        setPhotoUri(result.assets[0].uri);
      }
    } catch (pickerError) {
      if (isMounted.current) {
        showLocalizedAlert(
          language,
          'No se pudo abrir la galería',
          pickerError instanceof Error ? pickerError.message : 'Intenta seleccionar tu foto otra vez.',
        );
      }
    }
  };

  const useCurrentLocation = async () => {
    setIsLocating(true);
    setError('');
    try {
      const result = await getCurrentServiceLocation();
      if (!result.granted) {
        if (isMounted.current) setError('Permite el acceso a tu ubicación o escribe tu zona manualmente.');
        return;
      }
      if (!isMounted.current) return;
      update({ serviceLocation: result.label, serviceCoordinates: result.coordinates });
    } catch (locationError) {
      if (isMounted.current) {
        setError(
          locationError instanceof Error
            ? `No se pudo obtener la ubicación: ${locationError.message}`
            : 'No se pudo obtener la ubicación. Escribe tu zona manualmente.',
        );
      }
    } finally {
      if (isMounted.current) setIsLocating(false);
    }
  };

  const toggleSpecialty = (specialty: string) => {
    triggerSelectionHaptic();
    update({
      specialties: draft.specialties.includes(specialty)
        ? draft.specialties.filter((item) => item !== specialty)
        : [...draft.specialties, specialty],
    });
  };

  const toggleDay = (day: string) => {
    triggerSelectionHaptic();
    update({
      availability: {
        ...draft.availability,
        days: draft.availability.days.includes(day)
          ? draft.availability.days.filter((item) => item !== day)
          : [...draft.availability.days, day],
      },
    });
  };

  const continueSetup = async () => {
    if (submitting) return;
    setError('');
    if (step === 0) {
      const validation = identitySchema.safeParse(draft);
      if (!validation.success) {
        setError(validation.error.issues[0]?.message ?? 'Revisa los datos de tu perfil.');
        return;
      }
      setStep(1);
      return;
    }

    if (step === 1) {
      const validation = experienceSchema.safeParse(draft);
      if (!validation.success) {
        setError(validation.error.issues[0]?.message ?? 'Revisa tu experiencia y especialidades.');
        return;
      }
      setStep(2);
      return;
    }

    const availabilityValidation = availabilitySchema.safeParse(draft.availability);
    if (!availabilityValidation.success) {
      setError(availabilityValidation.error.issues[0]?.message ?? 'Revisa tus días y horarios.');
      return;
    }

    setSubmitting(true);
    try {
      await onComplete({
        ...account,
        photoUri: photoUri ?? account.photoUri,
        profilePhotoUri: photoUri,
        caregiverSetupDraft: undefined,
        caregiverProfile: {
          identificationNumber: draft.identificationNumber.trim(),
          rfc: draft.rfc.trim().toUpperCase(),
          professionalTitle: draft.professionalTitle.trim(),
          serviceLocation: draft.serviceLocation.trim(),
          serviceCoordinates: draft.serviceCoordinates,
          description: draft.description.trim(),
          yearsExperience: Number(draft.yearsExperience),
          hourlyRate: Number(draft.hourlyRate),
          specialties: draft.specialties,
          availability: draft.availability,
        },
      });
    } catch (submissionError) {
      if (isMounted.current) {
        setError(submissionError instanceof Error ? submissionError.message : 'No se pudo crear tu perfil.');
      }
    } finally {
      if (isMounted.current) setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
      keyboardVerticalOffset={0}
      style={styles.screen}
    >
      <View style={styles.header}>
        <Pressable accessibilityLabel={step === 0 ? 'Salir del registro' : 'Paso anterior'} onPress={step === 0 ? onCancel : () => setStep(step - 1)} style={styles.backButton}>
          <Text style={styles.backText}>{"<"}</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Perfil de cuidador</Text>
        <Text style={styles.stepCount}>{step + 1} de 3</Text>
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${((step + 1) / 3) * 100}%` }]} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, width >= 720 && styles.contentWide]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        style={styles.scrollView}
      >
        {step === 0 && (
          <>
            <Text style={styles.eyebrow}>PRESENTACIÓN</Text>
            <Text style={styles.title}>Tu perfil, tu historia</Text>
            <Text style={styles.subtitle}>Cuéntales a las familias quién eres y cómo pueden reconocerte.</Text>

            <Pressable accessibilityRole="button" onPress={pickPhoto} style={styles.photoPicker}>
              {photoUri ? (
                <Image contentFit="cover" source={{ uri: photoUri }} style={styles.photo} />
              ) : (
                <View style={styles.photoPlaceholder}><Text style={styles.photoIcon}>＋</Text></View>
              )}
              <View style={styles.photoCopy}>
                <Text style={styles.photoTitle}>{photoUri ? 'Cambiar foto de perfil' : 'Agrega una foto de perfil'}</Text>
                <Text style={styles.fieldHint}>Una foto clara genera confianza · opcional</Text>
              </View>
              <Text style={styles.photoArrow}>›</Text>
            </Pressable>

            <Field
              label="Título profesional"
              onChangeText={(value) => update({ professionalTitle: value })}
              placeholder="Ej. Cuidadora de personas mayores"
              value={draft.professionalTitle}
            />
            <Field
              label="Zona donde ofreces cuidados"
              onChangeText={(value) => update({ serviceLocation: value, serviceCoordinates: undefined })}
              placeholder="Ej. Del Valle, Benito Juárez, CDMX"
              value={draft.serviceLocation}
            />
            <Pressable disabled={isLocating} onPress={useCurrentLocation} style={styles.locationButton}>
              <Text style={styles.locationButtonText}>
                {isLocating ? 'Buscando ubicación…' : '⌖  Usar mi ubicación actual'}
              </Text>
            </Pressable>
            <Field
              label="Cédula profesional"
              onChangeText={(value) => update({ identificationNumber: value })}
              placeholder="Número de cédula"
              value={draft.identificationNumber}
            />
            <Field
              autoCapitalize="characters"
              label="RFC"
              onChangeText={(value) => update({ rfc: value })}
              placeholder="Ej. XAXX010101000"
              value={draft.rfc}
            />
            <View style={styles.notice}>
              <Text style={styles.noticeIcon}>ⓘ</Text>
              <Text style={styles.noticeText}>La cédula y el RFC son datos de demostración. En esta versión no se envían ni se verifican.</Text>
            </View>
          </>
        )}

        {step === 1 && (
          <>
            <Text style={styles.eyebrow}>EXPERIENCIA</Text>
            <Text style={styles.title}>¿Cómo puedes ayudar?</Text>
            <Text style={styles.subtitle}>Comparte tu experiencia y los servicios que ofreces.</Text>

            <View style={[styles.row, compactFields && styles.rowCompact]}>
              <Field
                keyboardType="number-pad"
                label="Años de experiencia"
                onChangeText={(value) => update({ yearsExperience: value })}
                placeholder="Ej. 5"
                value={draft.yearsExperience}
                wrapperStyle={compactFields ? styles.halfFieldCompact : styles.halfField}
              />
              <Field
                keyboardType="decimal-pad"
                label="Tarifa por hora (MXN)"
                onChangeText={(value) => update({ hourlyRate: value })}
                placeholder="Ej. 180"
                value={draft.hourlyRate}
                wrapperStyle={compactFields ? styles.halfFieldCompact : styles.halfField}
              />
            </View>
            <Field
              label="Cuéntanos sobre ti"
              multiline
              onChangeText={(value) => update({ description: value })}
              placeholder="Describe tu experiencia y cómo acompañas a las personas mayores."
              value={draft.description}
              wrapperStyle={styles.descriptionField}
            />

            <Text style={styles.label}>Tus especialidades</Text>
            <Text style={styles.fieldHint}>Selecciona todas las que correspondan.</Text>
            <View style={styles.chipList}>
              {specialtyOptions.map((specialty) => {
                const selected = draft.specialties.includes(specialty);
                return (
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: selected }}
                    key={specialty}
                    onPress={() => toggleSpecialty(specialty)}
                    style={[styles.chip, selected && styles.selectedChip]}
                  >
                    <Text style={[styles.chipText, selected && styles.selectedChipText]}>
                      {selected ? '• ' : '+ '}{specialty}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        {step === 2 && (
          <>
            <Text style={styles.eyebrow}>DISPONIBILIDAD</Text>
            <Text style={styles.title}>¿Cuándo estás disponible?</Text>
            <Text style={styles.subtitle}>Las familias podrán encontrar horarios que se ajusten a ti.</Text>

            <Text style={styles.label}>Días disponibles</Text>
            <View style={styles.dayList}>
              {days.map((day) => {
                const selected = draft.availability.days.includes(day);
                return (
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: selected }}
                    key={day}
                    onPress={() => toggleDay(day)}
                    style={[styles.dayChip, selected && styles.selectedDayChip]}
                  >
                    <Text style={[styles.dayText, selected && styles.selectedDayText]}>{day}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, styles.scheduleLabel]}>Horario habitual</Text>
            <View style={[styles.row, compactFields && styles.rowCompact]}>
              <Field
                keyboardType="numbers-and-punctuation"
                label="Desde"
                onChangeText={(value) => update({ availability: { ...draft.availability, startTime: value } })}
                placeholder="08:00"
                value={draft.availability.startTime}
                wrapperStyle={compactFields ? styles.halfFieldCompact : styles.halfField}
              />
              <Field
                keyboardType="numbers-and-punctuation"
                label="Hasta"
                onChangeText={(value) => update({ availability: { ...draft.availability, endTime: value } })}
                placeholder="17:00"
                value={draft.availability.endTime}
                wrapperStyle={compactFields ? styles.halfFieldCompact : styles.halfField}
              />
            </View>
            <View style={styles.notice}>
              <Text style={styles.noticeIcon}>ⓘ</Text>
              <Text style={styles.noticeText}>Podrás actualizar tus días y horarios cuando quieras.</Text>
            </View>
          </>
        )}

        {!!error && <FormNotice message={error} />}
      </ScrollView>

      <View style={styles.footer}>
        <Text style={styles.footerNote}>Usaremos esta información para crear tu perfil y ayudarte a conectar con familias.</Text>
        <AppButton
          label={step === 2 ? 'Crear perfil' : 'Continuar'}
          loading={submitting}
          onPress={() => void continueSetup()}
          style={styles.continueButton}
          labelStyle={styles.continueText}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

function Field({
  autoCapitalize,
  keyboardType = 'default',
  label,
  multiline = false,
  onChangeText,
  placeholder,
  value,
  wrapperStyle,
}: {
  autoCapitalize?: 'none' | 'sentences' | 'characters';
  keyboardType?: KeyboardTypeOptions;
  label: string;
  multiline?: boolean;
  onChangeText: (value: string) => void;
  placeholder: string;
  value: string;
  wrapperStyle?: object;
}) {
  return (
    <View style={[styles.field, wrapperStyle]}>
      <FormField
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        label={label}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder={placeholder}
        value={value}
        inputStyle={[styles.input, multiline && styles.multilineInput]}
      />
    </View>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  screen: { backgroundColor: colors.canvas, flex: 1 },
  scrollView: { flex: 1 },
  header: { alignItems: 'center', backgroundColor: colors.surface, flexDirection: 'row', height: 54, justifyContent: 'center' },
  backButton: { alignItems: 'center', height: 44, justifyContent: 'center', left: 13, position: 'absolute', width: 44 },
  backText: { color: colors.ink, fontSize: 31, lineHeight: 34, marginTop: -4 },
  headerTitle: { color: colors.tealDark, fontSize: 14, fontWeight: '800' },
  stepCount: { color: colors.muted, fontSize: 10, position: 'absolute', right: 18 },
  progressTrack: { backgroundColor: colors.line, height: 3 },
  progressFill: { backgroundColor: colors.teal, height: 3 },
  content: { alignSelf: 'center', maxWidth: 640, paddingHorizontal: 22, paddingTop: 25, paddingBottom: 22, width: '100%' },
  contentWide: { paddingHorizontal: 30, paddingTop: 32, paddingBottom: 30 },
  eyebrow: { color: colors.tealDark, fontSize: 10, fontWeight: '800', letterSpacing: 1.1 },
  title: { color: colors.tealDark, fontSize: 23, fontWeight: '800', marginTop: 8 },
  subtitle: { color: colors.muted, fontSize: 12, lineHeight: 18, marginBottom: 21, marginTop: 6 },
  photoPicker: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 15, borderWidth: 1, flexDirection: 'row', marginBottom: 19, padding: 12 },
  photoPlaceholder: { alignItems: 'center', backgroundColor: colors.tealPale, borderRadius: 29, height: 58, justifyContent: 'center', width: 58 },
  photo: { backgroundColor: colors.tealPale, borderRadius: 29, height: 58, width: 58 },
  photoIcon: { color: colors.tealDark, fontSize: 25, fontWeight: '400' },
  photoCopy: { flex: 1, marginLeft: 12 },
  photoTitle: { color: colors.tealDark, fontSize: 12, fontWeight: '700' },
  photoArrow: { color: colors.tealDark, fontSize: 24, marginHorizontal: 4 },
  locationButton: { alignSelf: 'flex-start', backgroundColor: colors.tealPale, borderRadius: 10, marginBottom: 13, marginTop: -7, paddingHorizontal: 11, paddingVertical: 9 },
  locationButtonText: { color: colors.muted, fontSize: 10, fontWeight: '700' },
  field: { marginBottom: 15 },
  label: { color: colors.ink, fontSize: 11, fontWeight: '700', marginBottom: 7 },
  fieldHint: { color: colors.muted, fontSize: 10, lineHeight: 15, marginBottom: 8 },
  input: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 11, borderWidth: 1, color: colors.ink, fontSize: 12, height: 47, paddingHorizontal: 13 },
  multilineInput: { height: 102, paddingTop: 12, textAlignVertical: 'top' },
  notice: { alignItems: 'flex-start', backgroundColor: colors.tealPale, borderRadius: 11, flexDirection: 'row', marginTop: 2, padding: 11 },
  noticeIcon: { color: colors.tealDark, fontSize: 14, marginRight: 7 },
  noticeText: { color: colors.muted, flex: 1, fontSize: 10, lineHeight: 15 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  rowCompact: { flexDirection: 'column' },
  halfField: { flex: 1, marginRight: 8 },
  halfFieldCompact: { flex: 0, marginRight: 0, width: '100%' },
  descriptionField: { marginTop: 1 },
  chipList: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 3 },
  chip: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 18, borderWidth: 1, marginBottom: 8, marginRight: 7, paddingHorizontal: 11, paddingVertical: 9 },
  selectedChip: { backgroundColor: colors.tealPale, borderColor: colors.tealDark },
  chipText: { color: colors.muted, fontSize: 10, fontWeight: '600' },
  selectedChipText: { color: colors.tealDark },
  dayList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  dayChip: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 13, borderWidth: 1, height: 42, justifyContent: 'center', width: 42 },
  selectedDayChip: { backgroundColor: colors.teal, borderColor: colors.tealDark },
  dayText: { color: colors.muted, fontSize: 10, fontWeight: '700' },
  selectedDayText: { color: colors.white },
  scheduleLabel: { marginTop: 23 },
  footer: { backgroundColor: colors.surface, borderTopColor: colors.line, borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 12 },
  footerNote: { color: colors.muted, fontSize: 11, lineHeight: 16, marginBottom: 9, textAlign: 'center' },
  continueButton: { alignItems: 'center', backgroundColor: colors.teal, borderRadius: 15, paddingVertical: 14 },
  continueText: { color: colors.white, fontSize: 13, fontWeight: '800' },
}));
