import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, useWindowDimensions, View, StyleSheet } from 'react-native';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { LocalizedText as Text } from '../components/LocalizedText';
import { AppButton } from '../components/AppButton';
import { FormField } from '../components/FormField';
import { FormNotice } from '../components/FormNotice';
import { PaymentProgressBar } from '../components/PaymentProgressBar';
import { confirmarPago, crearPaymentIntent, createServicio, getAbuelos, updateServicio } from '../api/auth';
import { colors , createThemedStyles} from '../theme';
import type { Caregiver, Servicio } from '../types';
import { mapServicio } from '../utils/servicio';

type Props = {
  caregiver?: Caregiver;
  servicio?: Servicio;
  token: string;
  onBack: () => void;
  onCreated: (servicio: Servicio) => void;
};

type Patient = { id: number; nombre: string };

const serviceFormSchema = z.object({
  nota: z.string().max(500, 'La nota no puede exceder 500 caracteres.'),
  inicio: z.string().min(1, 'Ingresa la fecha y hora de inicio.').refine((value) => !Number.isNaN(Date.parse(value)), 'Usa el formato AAAA-MM-DDTHH:mm.'),
  fin: z.string().min(1, 'Ingresa la fecha y hora de fin.').refine((value) => !Number.isNaN(Date.parse(value)), 'Usa el formato AAAA-MM-DDTHH:mm.'),
  tarifaHora: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Ingresa una tarifa válida.').refine((value) => Number(value) > 0, 'La tarifa debe ser mayor que cero.'),
  comision: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Ingresa un porcentaje válido.').refine((value) => Number(value) <= 100, 'La comisión no puede superar 100%.'),
  estado: z.string().trim().min(1, 'El estado es obligatorio.'),
  estadoPago: z.string().trim().min(1, 'El estado de pago es obligatorio.'),
}).superRefine(({ inicio, fin }, context) => {
  const start = Date.parse(inicio);
  const end = Date.parse(fin);
  if (!Number.isNaN(start) && !Number.isNaN(end) && end <= start) {
    context.addIssue({ code: 'custom', message: 'La hora de fin debe ser posterior a la de inicio.', path: ['fin'] });
  }
});

type ServiceFormValues = z.infer<typeof serviceFormSchema>;

function localDateTime(offsetHours: number) {
  const date = new Date(Date.now() + offsetHours * 60 * 60 * 1000);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toIso(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString();
}

function toLocalInput(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (item: number) => String(item).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function ServiceRequestScreen({ caregiver, servicio, token, onBack, onCreated }: Props) {
  const isEditing = !!servicio;
  const caregiverName = servicio?.cuidador_nombre ?? caregiver?.name ?? 'Cuidador';
  const { width } = useWindowDimensions();
  const compactFields = width < 390;
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedAbueloId, setSelectedAbueloId] = useState<number | null>(servicio?.abuelo_id ?? null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);
  const [estadoPagoLocal, setEstadoPagoLocal] = useState(servicio?.estado_pago ?? 'pendiente');
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: {
      nota: servicio?.nota ?? `Servicio de acompañamiento con ${caregiverName}`,
      inicio: toLocalInput(servicio?.inicio) || localDateTime(1),
      fin: toLocalInput(servicio?.fin) || localDateTime(3),
      tarifaHora: String(servicio?.tarifa_hora ?? caregiver?.hourlyRate ?? 0),
      comision: String(servicio?.comision ?? 5),
      estado: servicio?.estado ?? 'activo',
      estadoPago: servicio?.estado_pago ?? 'pendiente',
    },
  });
  const inicio = useWatch({ control, name: 'inicio' });
  const fin = useWatch({ control, name: 'fin' });
  const tarifaHora = useWatch({ control, name: 'tarifaHora' });
  const estado = useWatch({ control, name: 'estado' });

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await getAbuelos(token);
        if (!active) return;
        const list = data
          .map((item) => ({ id: Number(item.id), nombre: String(item.nombre ?? `Paciente ${String(item.id ?? '')}`) }))
          .filter((item) => Number.isFinite(item.id) && item.id > 0);
        setPatients(list);
        setSelectedAbueloId((current) => current ?? list[0]?.id ?? null);
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'No se pudieron cargar tus pacientes.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [token]);

  const hours = useMemo(() => {
    const start = new Date(inicio).getTime();
    const end = new Date(fin).getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 0;
    return (end - start) / (60 * 60 * 1000);
  }, [inicio, fin]);

  const total = useMemo(() => {
    const hourlyRate = Number(tarifaHora);
    return Number.isFinite(hourlyRate) ? hourlyRate * hours : Number.NaN;
  }, [tarifaHora, hours]);

  const submit = handleSubmit(async (values) => {
    const cuidadorId = Number(servicio?.cuidador_id ?? caregiver?.id);
    const patientId = selectedAbueloId;
    if (patientId === null && !isEditing) { setError('Selecciona un paciente para el servicio.'); return; }
    if (!Number.isFinite(cuidadorId)) { setError('El cuidador elegido no tiene un identificador válido.'); return; }
    setError('');
    try {
      if (isEditing && servicio) {
        const response = await updateServicio(servicio.id, {
          nota: values.nota.trim() || `Servicio con ${caregiverName}`,
          inicio: toIso(values.inicio),
          fin: toIso(values.fin),
          tarifa_hora: Number(values.tarifaHora),
          total,
          comision: Number(values.comision),
          estado: values.estado,
          estado_pago: values.estadoPago,
        }, token);
        onCreated(mapServicio(response));
      } else if (patientId !== null) {
        const response = await createServicio({
          abuelo_id: patientId,
          cuidador_id: cuidadorId,
          nota: values.nota.trim() || `Servicio con ${caregiverName}`,
          inicio: toIso(values.inicio),
          fin: toIso(values.fin),
          tarifa_hora: Number(values.tarifaHora),
          total,
          comision: Number(values.comision),
          estado: 'activo',
          estado_pago: 'pendiente',
        }, token);
        onCreated(mapServicio(response));
      } else {
        setError('Selecciona un paciente para el servicio.');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : isEditing ? 'No se pudo actualizar el servicio.' : 'No se pudo enviar la solicitud.');
    }
  });

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
      keyboardVerticalOffset={0}
      style={styles.screen}
    >
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} style={styles.scrollView}>
        <Pressable accessibilityLabel="Volver" onPress={onBack} style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.eyebrow}>{isEditing ? 'EDITAR SERVICIO' : 'NUEVA SOLICITUD'}</Text>
        <Text style={styles.title}>{isEditing ? 'Editar servicio' : 'Solicitar servicio'}</Text>
        <Text style={styles.subtitle}>{isEditing ? `Servicio #${servicio?.id} con ${caregiverName}.` : `Se enviará a ${caregiverName} con los datos del cuidado.`}</Text>

        {!isEditing && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Paciente</Text>
            {loading ? <ActivityIndicator color={colors.tealDark} /> : null}
            {!loading && patients.length === 0 && (
              <Text style={styles.helper}>Agrega un paciente en Mi cuenta para poder solicitar el servicio.</Text>
            )}
            {patients.map((patient) => (
              <Pressable
                accessibilityRole="button"
                key={patient.id}
                onPress={() => {
                  setSelectedAbueloId(patient.id);
                  setError('');
                }}
                style={[styles.patientCard, selectedAbueloId === patient.id && styles.selectedPatientCard]}
              >
                <View style={styles.patientAvatar}><Text style={styles.patientAvatarText}>{patient.nombre.charAt(0).toUpperCase()}</Text></View>
                <Text style={styles.patientName}>{patient.nombre}</Text>
                <Text style={styles.patientId}>ID {patient.id}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Detalles del servicio</Text>
          <Controller
            control={control}
            name="nota"
            render={({ field, fieldState }) => (
              <FormField
                label="Nota"
                multiline
                numberOfLines={3}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                value={field.value}
                error={fieldState.error?.message}
                inputStyle={[styles.input, styles.multilineInput]}
              />
            )}
          />
          <View style={[styles.row, compactFields && styles.rowCompact]}>
            <View style={styles.field}>
              <Controller
                control={control}
                name="inicio"
                render={({ field, fieldState }) => (
                  <FormField
                    label="Inicio"
                    onBlur={field.onBlur}
                    onChangeText={field.onChange}
                    value={field.value}
                    error={fieldState.error?.message}
                    inputStyle={styles.input}
                  />
                )}
              />
            </View>
            <View style={styles.field}>
              <Controller
                control={control}
                name="fin"
                render={({ field, fieldState }) => (
                  <FormField
                    label="Fin"
                    onBlur={field.onBlur}
                    onChangeText={field.onChange}
                    value={field.value}
                    error={fieldState.error?.message}
                    inputStyle={styles.input}
                  />
                )}
              />
            </View>
          </View>
          <View style={[styles.row, compactFields && styles.rowCompact]}>
            <View style={styles.field}>
              <Controller
                control={control}
                name="tarifaHora"
                render={({ field, fieldState }) => (
                  <FormField
                    keyboardType="decimal-pad"
                    label="Tarifa por hora"
                    onBlur={field.onBlur}
                    onChangeText={field.onChange}
                    value={field.value}
                    error={fieldState.error?.message}
                    inputStyle={styles.input}
                  />
                )}
              />
            </View>
            <View style={styles.field}>
              <Controller
                control={control}
                name="comision"
                render={({ field, fieldState }) => (
                  <FormField
                    keyboardType="decimal-pad"
                    label="Comisión (%)"
                    onBlur={field.onBlur}
                    onChangeText={field.onChange}
                    value={field.value}
                    error={fieldState.error?.message}
                    inputStyle={styles.input}
                  />
                )}
              />
            </View>
          </View>
          {isEditing && servicio && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Pago del servicio (Stripe)</Text>
              <PaymentProgressBar estado={estadoPagoLocal} />
              {estadoPagoLocal !== 'pagado' && estadoPagoLocal !== 'liquidado' && (
                <View style={{ marginTop: 12 }}>
                  <AppButton
                    disabled={paying}
                    label={paying ? 'Procesando pago...' : `Pagar $${total} MXN con tarjeta`}
                    onPress={async () => {
                      setError('');
                      setPaying(true);
                      try {
                        const intent = await crearPaymentIntent(servicio.id, 'pm_card_visa', token);
                        const conf = await confirmarPago(servicio.id, intent.payment_intent_id, token);
                        setEstadoPagoLocal(conf.estado_pago || 'pagado');
                      } catch (e) {
                        setError(e instanceof Error ? e.message : 'No se pudo procesar el pago.');
                      } finally {
                        setPaying(false);
                      }
                    }}
                  />
                </View>
              )}
            </View>
          )}
          {isEditing && (
            <View style={[styles.row, compactFields && styles.rowCompact]}>
              <View style={styles.field}>
                <Controller
                  control={control}
                  name="estado"
                  render={({ field, fieldState }) => (
                    <FormField
                      label="Estado"
                      onBlur={field.onBlur}
                      onChangeText={field.onChange}
                      value={field.value}
                      error={fieldState.error?.message}
                      inputStyle={styles.input}
                    />
                  )}
                />
              </View>
              <View style={styles.field}>
                <Controller
                  control={control}
                  name="estadoPago"
                  render={({ field, fieldState }) => (
                    <FormField
                      label="Pago"
                      onBlur={field.onBlur}
                      onChangeText={field.onChange}
                      value={field.value}
                      error={fieldState.error?.message}
                      inputStyle={styles.input}
                    />
                  )}
                />
              </View>
            </View>
          )}
          <Text style={styles.helper}>Formato de fechas: AAAA-MM-DDTHH:mm</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cuidador elegido</Text>
          <View style={styles.caregiverCard}>
            <View style={styles.patientAvatar}><Text style={styles.patientAvatarText}>{caregiverName.charAt(0).toUpperCase()}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.patientName}>{caregiverName}</Text>
              <Text style={styles.helper}>{caregiver?.title ?? `ID ${servicio?.cuidador_id ?? ''}`}</Text>
            </View>
            <Text style={styles.caregiverRate}>${tarifaHora}/h</Text>
          </View>
        </View>

        <View style={styles.summary}>
          <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Horas</Text><Text style={styles.summaryValue}>{hours.toFixed(2)}</Text></View>
          <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Total</Text><Text style={styles.summaryTotal}>{Number.isFinite(total) ? `$${total.toFixed(2)}` : '—'}</Text></View>
          <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Estado</Text><Text style={styles.summaryValue}>{isEditing ? estado : 'Pendiente de aceptación'}</Text></View>
        </View>

        {!!error && <FormNotice message={error} />}
      </ScrollView>

      <View style={styles.bottom}>
        <AppButton
          disabled={loading}
          label={isEditing ? 'Guardar cambios' : 'Enviar solicitud'}
          loading={isSubmitting}
          onPress={() => void submit()}
          style={styles.submitButton}
          labelStyle={styles.submitText}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  screen: { backgroundColor: colors.canvas, flex: 1 },
  scrollView: { flex: 1 },
  content: { alignSelf: 'center', maxWidth: 760, paddingHorizontal: 20, paddingTop: 52, paddingBottom: 24, width: '100%' },
  backButton: { backgroundColor: colors.surface, borderRadius: 20, height: 38, justifyContent: 'center', position: 'absolute', left: 18, top: 12, width: 38 },
  backText: { color: colors.ink, fontSize: 30, lineHeight: 34, marginLeft: 11, marginTop: -3 },
  eyebrow: { color: colors.tealDark, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  title: { color: colors.tealDark, fontSize: 24, fontWeight: '800', marginTop: 6 },
  subtitle: { color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 5 },
  section: { backgroundColor: colors.surface, borderRadius: 18, marginTop: 18, padding: 14 },
  sectionTitle: { color: colors.tealDark, fontSize: 13, fontWeight: '800', marginBottom: 10 },
  patientCard: { alignItems: 'center', backgroundColor: colors.canvas, borderRadius: 13, flexDirection: 'row', marginBottom: 8, padding: 10 },
  selectedPatientCard: { backgroundColor: colors.tealPale, borderColor: colors.tealDark, borderWidth: 1 },
  patientAvatar: { alignItems: 'center', backgroundColor: colors.teal, borderRadius: 18, height: 36, justifyContent: 'center', width: 36 },
  patientAvatarText: { color: colors.white, fontSize: 14, fontWeight: '800' },
  patientName: { color: colors.ink, flex: 1, fontSize: 12, fontWeight: '700', marginLeft: 10 },
  patientId: { color: colors.muted, fontSize: 9 },
  label: { color: colors.muted, fontSize: 10, fontWeight: '700', marginBottom: 5, marginTop: 8 },
  input: { backgroundColor: colors.canvas, borderRadius: 10, color: colors.ink, fontSize: 11, paddingHorizontal: 11, paddingVertical: 10 },
  multilineInput: { minHeight: 88, textAlignVertical: 'top' },
  row: { flexDirection: 'row', gap: 9 },
  rowCompact: { flexDirection: 'column', gap: 0 },
  field: { flex: 1 },
  helper: { color: colors.muted, fontSize: 9, lineHeight: 13, marginTop: 7 },
  caregiverCard: { alignItems: 'center', backgroundColor: colors.canvas, borderRadius: 13, flexDirection: 'row', padding: 10 },
  caregiverRate: { color: colors.tealDark, fontSize: 11, fontWeight: '800' },
  summary: { backgroundColor: colors.tealPale, borderRadius: 18, marginTop: 18, padding: 14 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 7 },
  summaryLabel: { color: colors.muted, fontSize: 11 },
  summaryValue: { color: colors.ink, fontSize: 11, fontWeight: '700' },
  summaryTotal: { color: colors.tealDark, fontSize: 14, fontWeight: '800' },
  bottom: { backgroundColor: colors.surface, borderTopColor: colors.line, borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 10 },
  submitButton: { alignSelf: 'stretch', borderRadius: 14 },
  submitText: { color: colors.white, fontSize: 13, fontWeight: '800' },
}));
