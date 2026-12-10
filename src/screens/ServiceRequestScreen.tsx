import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, useWindowDimensions, View, StyleSheet } from 'react-native';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { LocalizedText as Text } from '../components/LocalizedText';
import { AppButton } from '../components/AppButton';
import { FormField } from '../components/FormField';
import { FormNotice } from '../components/FormNotice';
import { PaymentProgressBar } from '../components/PaymentProgressBar';
import { StripeCheckoutButton } from '../components/StripeCheckoutButton';
import { confirmarPago, crearPaymentIntent, createServicio, getAbuelos, getPagoRecibo, getPagosConfig, updateServicio, type PagoRecibo } from '../api/auth';
import { colors , createThemedStyles} from '../theme';
import type { Caregiver, Servicio } from '../types';
import { mapServicio } from '../utils/servicio';

type Props = {
  caregiver?: Caregiver;
  servicio?: Servicio;
  token: string;
  readOnly?: boolean;
  onBack: () => void;
  onCreated: (servicio: Servicio) => void;
  onPaymentUpdated?: () => void;
  onRegisterAbuelo?: () => void;
};

type Patient = { id: number; nombre: string };

const serviceFormSchema = z.object({
  nota: z.string().max(500, 'La nota no puede exceder 500 caracteres.'),
  inicio: z.string().min(1, 'Ingresa la fecha y hora de inicio.').refine((value) => !Number.isNaN(Date.parse(value)), 'Usa el formato AAAA-MM-DDTHH:mm.'),
  fin: z.string().min(1, 'Ingresa la fecha y hora de fin.').refine((value) => !Number.isNaN(Date.parse(value)), 'Usa el formato AAAA-MM-DDTHH:mm.'),
  tarifaHora: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Ingresa una tarifa válida.').refine((value) => Number(value) > 0, 'La tarifa debe ser mayor que cero.'),
  comision: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Ingresa un porcentaje válido.').refine((value) => Number(value) <= 100, 'La comisión no puede superar 100%.'),
  estado: z.string().trim().min(1, 'El estado es obligatorio.'),
}).superRefine(({ inicio, fin }, context) => {
  const start = Date.parse(inicio);
  const end = Date.parse(fin);
  if (!Number.isNaN(start) && !Number.isNaN(end) && end <= start) {
    context.addIssue({ code: 'custom', message: 'La hora de fin debe ser posterior a la de inicio.', path: ['fin'] });
  }
});

type ServiceFormValues = z.infer<typeof serviceFormSchema>;

function formatCurrency(value: number) {
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(value);
}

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

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Horario pendiente';
  return date.toLocaleString('es-MX', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function isFutureDateTime(value: string) {
  return new Date(value).getTime() > Date.now();
}

export function ServiceRequestScreen({ caregiver, servicio, token, readOnly = false, onBack, onCreated, onPaymentUpdated, onRegisterAbuelo }: Props) {
  const isEditing = !!servicio;
  const caregiverName = servicio?.cuidador_nombre ?? caregiver?.name ?? 'Cuidador';
  const { width } = useWindowDimensions();
  const compactFields = width < 390;
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedAbueloId, setSelectedAbueloId] = useState<number | null>(servicio?.abuelo_id ?? null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [step, setStep] = useState(0);
  const [paying, setPaying] = useState(false);
  const [estadoPagoLocal, setEstadoPagoLocal] = useState(servicio?.estado_pago ?? 'pendiente');
  const [stripePublishableKey, setStripePublishableKey] = useState('');
  const [stripeConfigError, setStripeConfigError] = useState('');
  const [receipt, setReceipt] = useState<PagoRecibo | null>(null);
  const {
    control,
    handleSubmit,
    setValue,
    trigger,
    formState: { errors: formErrors, isSubmitting },
  } = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: {
      nota: servicio?.nota ?? `Servicio de acompañamiento con ${caregiverName}`,
      inicio: toLocalInput(servicio?.inicio) || localDateTime(1),
      fin: toLocalInput(servicio?.fin) || localDateTime(3),
      tarifaHora: String(servicio?.tarifa_hora ?? caregiver?.hourlyRate ?? 0),
      comision: String(servicio?.comision ?? 5),
      estado: servicio?.estado ?? 'activo',
    },
  });
  const inicio = useWatch({ control, name: 'inicio' });
  const fin = useWatch({ control, name: 'fin' });
  const tarifaHora = useWatch({ control, name: 'tarifaHora' });
  const estado = useWatch({ control, name: 'estado' });
  const selectedDate = inicio.slice(0, 10);
  const selectedTime = inicio.slice(11, 16);
  const dateOptions = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() + index);
    const pad = (value: number) => String(value).padStart(2, '0');
    return {
      key: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
      weekday: index === 0 ? 'Hoy' : index === 1 ? 'Mañana' : date.toLocaleDateString('es-MX', { weekday: 'short' }),
      day: date.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }),
    };
  }), []);
  const stepTitles = ['Persona', 'Horario', 'Resumen'];

  useEffect(() => {
    if (!isEditing || !servicio) return undefined;
    let active = true;
    void getPagosConfig(token)
      .then((config) => {
        if (!active) return;
        if (!config.publishableKey || !config.stripeConfigurado) {
          setStripeConfigError('Los pagos no están disponibles en este momento.');
          return;
        }
        setStripePublishableKey(config.publishableKey);
        setStripeConfigError('');
      })
      .catch(() => {
        if (active) setStripeConfigError('No pudimos conectar con el servicio de pagos. Inténtalo más tarde.');
      });
    return () => { active = false; };
  }, [isEditing, servicio, token]);

  useEffect(() => {
    if (!servicio || !['pagado', 'liquidado'].includes(estadoPagoLocal)) return undefined;
    let active = true;
    void getPagoRecibo(servicio.id, token)
      .then((data) => { if (active) setReceipt(data); })
      .catch((receiptError) => {
        if (active) setError(receiptError instanceof Error ? receiptError.message : 'No se pudo cargar el recibo.');
      });
    return () => { active = false; };
  }, [estadoPagoLocal, servicio, token]);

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

  const chooseDate = (date: string) => {
    const start = new Date(inicio);
    const end = new Date(fin);
    const startTime = Number.isNaN(start.getTime()) ? '09:00' : `${String(start.getHours()).padStart(2, '0')}:${String(start.getMinutes()).padStart(2, '0')}`;
    const endTime = Number.isNaN(end.getTime()) ? '11:00' : `${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}`;
    setValue('inicio', `${date}T${startTime}`, { shouldValidate: true });
    setValue('fin', `${date}T${endTime}`, { shouldValidate: true });
  };

  const chooseTime = (time: string) => {
    const start = new Date(`${selectedDate}T${time}`);
    if (Number.isNaN(start.getTime())) return;
    const duration = Math.max(1, hours || 2);
    start.setHours(start.getHours() + duration);
    setValue('inicio', `${selectedDate}T${time}`, { shouldValidate: true });
    setValue('fin', toLocalInput(start.toISOString()), { shouldValidate: true });
  };

  const adjustDuration = (amount: number) => {
    const start = new Date(inicio);
    if (Number.isNaN(start.getTime())) return;
    const duration = Math.min(12, Math.max(1, Math.round(hours || 2) + amount));
    start.setHours(start.getHours() + duration);
    setValue('fin', toLocalInput(start.toISOString()), { shouldValidate: true });
  };

  const advanceStep = async () => {
    setError('');
    if (step === 0) {
      if (loading) return;
      if (!patients.length) {
        setError('Registra a una persona mayor para continuar.');
        return;
      }
      if (selectedAbueloId === null) {
        setError('Selecciona a la persona que recibirá los cuidados.');
        return;
      }
      setStep(1);
      return;
    }
    if (step === 1) {
      if (new Date(inicio).getTime() <= Date.now()) {
        setError('Elige una fecha y hora futuras para el servicio.');
        return;
      }
      const valid = await trigger(['nota', 'inicio', 'fin', 'tarifaHora', 'comision']);
      if (valid) setStep(2);
    }
  };

  const submit = handleSubmit(async (values) => {
    const cuidadorId = Number(servicio?.cuidador_id ?? caregiver?.id);
    const patientId = selectedAbueloId;
    if (patientId === null && !isEditing) { setError('Selecciona un paciente para el servicio.'); return; }
    if (!Number.isFinite(cuidadorId)) { setError('El cuidador elegido no tiene un identificador válido.'); return; }
    if (!isEditing && !isFutureDateTime(values.inicio)) {
      setError('Elige una fecha y hora futuras para el servicio.');
      return;
    }
    if (!isEditing && caregiver?.verified !== true) {
      setError('Este cuidador aún no está verificado y no puede recibir solicitudes.');
      return;
    }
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
        const mapped = mapServicio(response);
        try {
          const intent = await crearPaymentIntent(mapped.id, undefined, token);
          if (intent?.payment_intent_id) {
            await confirmarPago(mapped.id, intent.payment_intent_id, token);
            mapped.estado_pago = 'pagado';
          }
        } catch {
          // Si no hay tarjeta guardada o Stripe no confirma automáticamente, queda pendiente
        }
        onCreated(mapped);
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
        <Text style={styles.eyebrow}>{readOnly ? 'DETALLE DEL SERVICIO' : isEditing ? 'EDITAR SERVICIO' : 'NUEVA SOLICITUD'}</Text>
        <Text style={styles.title}>{readOnly ? 'Detalle del servicio' : isEditing ? 'Editar servicio' : 'Solicitar servicio'}</Text>
        <Text style={styles.subtitle}>{isEditing ? `Servicio #${servicio?.id} con ${caregiverName}.` : `Se enviará a ${caregiverName} con los datos del cuidado.`}</Text>

        {!isEditing && (
          <View style={styles.stepper}>
            {stepTitles.map((title, index) => (
              <View key={title} style={styles.stepItem}>
                <View style={[styles.stepCircle, index <= step && styles.stepCircleActive]}>
                  <Text style={[styles.stepNumber, index <= step && styles.stepNumberActive]}>{index + 1}</Text>
                </View>
                <Text style={[styles.stepTitle, index === step && styles.stepTitleActive]}>{title}</Text>
                {index < stepTitles.length - 1 && <View style={[styles.stepLine, index < step && styles.stepLineActive]} />}
              </View>
            ))}
          </View>
        )}

        {!isEditing && step === 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>¿Quién recibirá los cuidados?</Text>
            {loading ? <ActivityIndicator color={colors.tealDark} /> : null}
            {!loading && patients.length === 0 && (
              <View style={styles.emptyPatients}>
                <Text style={styles.helper}>Registra a una persona mayor antes de solicitar el servicio.</Text>
                {!!onRegisterAbuelo && (
                  <Pressable accessibilityRole="button" onPress={onRegisterAbuelo} style={styles.registerButton}>
                    <Text style={styles.registerButtonText}>Registrar abuelo</Text>
                  </Pressable>
                )}
              </View>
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

        {!isEditing && caregiver?.verified !== true && (
          <View style={styles.verificationWarning}>
            <Text style={styles.verificationTitle}>Cuidador pendiente de verificación</Text>
            <Text style={styles.helper}>Por seguridad, la plataforma solo permite solicitar servicios a cuidadores verificados.</Text>
          </View>
        )}

        {(isEditing || step === 1) && <View style={styles.section}>
          <Text style={styles.sectionTitle}>Fecha y cuidados</Text>
          {!isEditing && (
            <>
              <Text style={styles.fieldLabel}>Elige una fecha</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateStrip}>
                {dateOptions.map((option) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: option.key === selectedDate }}
                    key={option.key}
                    onPress={() => chooseDate(option.key)}
                    style={[styles.dateChip, option.key === selectedDate && styles.dateChipSelected]}
                  >
                    <Text style={[styles.dateWeekday, option.key === selectedDate && styles.dateSelectedText]}>{option.weekday}</Text>
                    <Text style={[styles.dateDay, option.key === selectedDate && styles.dateSelectedText]}>{option.day}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              {!!(formErrors.inicio?.message || formErrors.fin?.message) && (
                <Text accessibilityRole="alert" style={styles.validationError}>
                  {formErrors.inicio?.message ?? formErrors.fin?.message}
                </Text>
              )}
              <Text style={styles.fieldLabel}>Hora de inicio</Text>
              <View style={styles.timeChips}>
                {['08:00', '10:00', '12:00', '14:00', '16:00', '18:00'].map((time) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: selectedTime === time }}
                    key={time}
                    onPress={() => chooseTime(time)}
                    style={[styles.timeChip, selectedTime === time && styles.timeChipSelected]}
                  >
                    <Text style={[styles.timeText, selectedTime === time && styles.timeTextSelected]}>{time}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={styles.fieldLabel}>Duración</Text>
              <View style={styles.durationStepper}>
                <Pressable accessibilityLabel="Reducir duración" accessibilityRole="button" onPress={() => adjustDuration(-1)} style={styles.durationButton}>
                  <Text style={styles.durationButtonText}>−</Text>
                </Pressable>
                <Text style={styles.durationText}>{Math.max(1, Math.round(hours || 2))} horas</Text>
                <Pressable accessibilityLabel="Aumentar duración" accessibilityRole="button" onPress={() => adjustDuration(1)} style={styles.durationButton}>
                  <Text style={styles.durationButtonText}>+</Text>
                </Pressable>
              </View>
              <Text style={styles.helper}>Horario local: {selectedDate} · {selectedTime || '—'} a {fin.slice(11, 16) || '—'}</Text>
            </>
          )}
          <Controller
            control={control}
            name="nota"
            render={({ field, fieldState }) => (
              <FormField
                label="Nota"
                editable={!readOnly}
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
          {isEditing ? (
            <>
              <View style={[styles.row, compactFields && styles.rowCompact]}>
                <View style={styles.field}>
                  <Controller
                    control={control}
                    name="inicio"
                    render={({ field, fieldState }) => (
                      <FormField
                        label="Inicio"
                        editable={!readOnly}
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
                        editable={!readOnly}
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
                        editable={!readOnly}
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
                        editable={!readOnly}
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
            </>
          ) : (
            <View style={styles.rateDisplay}>
              <Text style={styles.summaryLabel}>Tarifa del cuidador</Text>
              <Text style={styles.rateValue}>${caregiver?.hourlyRate ?? 0} MXN / hora</Text>
            </View>
          )}
          {isEditing && servicio && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Pago del servicio (Stripe)</Text>
              <PaymentProgressBar estado={estadoPagoLocal} />
              <Text style={styles.paymentAmount}>Total: {formatCurrency(total)}</Text>
              {!servicio.aceptado_por_cuidador && estadoPagoLocal !== 'pagado' && estadoPagoLocal !== 'liquidado' && (
                <Text style={styles.helper}>El pago se habilitará cuando el cuidador acepte el servicio.</Text>
              )}
              {servicio.estado === 'cancelado' && <Text style={styles.helper}>Este servicio fue cancelado y ya no admite pagos.</Text>}
              {estadoPagoLocal !== 'pagado' && estadoPagoLocal !== 'liquidado' && servicio.aceptado_por_cuidador && servicio.estado !== 'cancelado' && (
                stripePublishableKey ? (
                  <StripeCheckoutButton
                    busy={paying}
                    onBusyChange={setPaying}
                    onError={setError}
                    onPaid={() => {
                      setEstadoPagoLocal('pagado');
                      onPaymentUpdated?.();
                    }}
                    onPending={(status) => {
                      setEstadoPagoLocal(status);
                      onPaymentUpdated?.();
                    }}
                    publishableKey={stripePublishableKey}
                    servicioId={servicio.id}
                    token={token}
                  />
                ) : (
                  <Text style={styles.helper}>{stripeConfigError || 'Conectando con el servicio de pagos...'}</Text>
                )
              )}
              {paying && <Text accessibilityLiveRegion="polite" style={styles.helper}>Procesando el pago de forma segura...</Text>}
              {!!receipt && (
                <View style={styles.receiptCard}>
                  <Text style={styles.receiptTitle}>Comprobante de pago</Text>
                  <Text style={styles.receiptLine}>Monto: {formatCurrency(receipt.monto_total)}</Text>
                  <Text style={styles.receiptLine}>Fecha: {new Date(receipt.fecha_pago).toLocaleString('es-MX')}</Text>
                  <Text style={styles.receiptLine}>Método: {receipt.metodo.tipo}{receipt.metodo.marca ? ` · ${receipt.metodo.marca}` : ''}{receipt.metodo.ultimos_4 ? ` •••• ${receipt.metodo.ultimos_4}` : ''}</Text>
                  <Text style={styles.receiptLine}>Folio: {receipt.folio}</Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      void Share.share({
                        message: `Comprobante Qualify\nServicio #${receipt.servicio_id}\nMonto: ${formatCurrency(receipt.monto_total)}\nFecha: ${new Date(receipt.fecha_pago).toLocaleString('es-MX')}\nFolio: ${receipt.folio}`,
                      }).catch(() => setError('No se pudo compartir el comprobante.'));
                    }}
                    style={styles.shareReceiptButton}
                  >
                    <Text style={styles.shareReceiptText}>Compartir comprobante</Text>
                  </Pressable>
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
                      editable={!readOnly}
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
          {isEditing && <Text style={styles.helper}>Formato de fechas: AAAA-MM-DDTHH:mm</Text>}
        </View>}

        {(isEditing || step === 2) && <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cuidador elegido</Text>
          <View style={styles.caregiverCard}>
            <View style={styles.patientAvatar}><Text style={styles.patientAvatarText}>{caregiverName.charAt(0).toUpperCase()}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.patientName}>{caregiverName}</Text>
              <Text style={styles.helper}>{caregiver?.title ?? `ID ${servicio?.cuidador_id ?? ''}`}{caregiver?.yearsExperience ? ` · ${caregiver.yearsExperience} años de experiencia` : ''}</Text>
            </View>
            <View style={styles.caregiverRateBlock}>
              {caregiver?.verified && <Text style={styles.verifiedBadge}>✓ Verificado</Text>}
              <Text style={styles.caregiverRate}>${tarifaHora}/h</Text>
            </View>
          </View>
        </View>}

        {(isEditing || step === 2) && <View style={styles.summary}>
          <Text style={styles.sectionTitle}>Resumen del servicio</Text>
          <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Persona mayor</Text><Text style={styles.summaryValue}>{patients.find((patient) => patient.id === selectedAbueloId)?.nombre ?? servicio?.abuelo_id ?? '—'}</Text></View>
          <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Horario</Text><Text style={styles.summaryValue}>{formatDateTime(inicio)} · {hours.toFixed(1)} h</Text></View>
          <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Horas</Text><Text style={styles.summaryValue}>{hours.toFixed(2)}</Text></View>
          <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Subtotal</Text><Text style={styles.summaryValue}>{Number.isFinite(total) ? `$${total.toFixed(2)}` : '—'}</Text></View>
          <Text style={styles.helper}>La plataforma retiene el 5% del pago al cuidador; no se agrega al total de la familia.</Text>
          <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Total</Text><Text style={styles.summaryTotal}>{Number.isFinite(total) ? `$${total.toFixed(2)} MXN` : '—'}</Text></View>
          <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Estado</Text><Text style={styles.summaryValue}>{isEditing ? estado : 'Pendiente de aceptación'}</Text></View>
          {!isEditing && <Text style={styles.helper}>El pago se habilitará cuando el cuidador acepte el servicio.</Text>}
        </View>}

        {!!error && <FormNotice message={error} />}
      </ScrollView>

      {!readOnly && (
        <View style={styles.bottom}>
          {!isEditing && step > 0 && (
            <Pressable accessibilityRole="button" onPress={() => { setError(''); setStep((current) => Math.max(0, current - 1)); }} style={styles.stepBackButton}>
              <Text style={styles.stepBackText}>Atrás</Text>
            </Pressable>
          )}
          <AppButton
            disabled={loading || (!isEditing && caregiver?.verified !== true)}
            label={isEditing ? 'Guardar cambios' : step < 2 ? 'Continuar' : 'Solicitar servicio'}
            loading={isSubmitting}
            onPress={() => {
              if (isEditing || step === 2) void submit();
              else void advanceStep();
            }}
            style={styles.submitButton}
            labelStyle={styles.submitText}
          />
        </View>
      )}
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
  stepper: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 },
  stepItem: { alignItems: 'center', flex: 1, flexDirection: 'row', gap: 5, justifyContent: 'center' },
  stepCircle: { alignItems: 'center', backgroundColor: colors.line, borderRadius: 16, height: 28, justifyContent: 'center', width: 28 },
  stepCircleActive: { backgroundColor: colors.teal },
  stepNumber: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  stepNumberActive: { color: colors.white },
  stepTitle: { color: colors.muted, fontSize: 10, fontWeight: '600' },
  stepTitleActive: { color: colors.tealDark, fontWeight: '800' },
  stepLine: { backgroundColor: colors.line, flex: 1, height: 2, marginHorizontal: 3 },
  stepLineActive: { backgroundColor: colors.teal },
  section: { backgroundColor: colors.surface, borderRadius: 18, marginTop: 18, padding: 14 },
  emptyPatients: { alignItems: 'center', paddingVertical: 8 },
  registerButton: { alignItems: 'center', backgroundColor: colors.teal, borderRadius: 12, justifyContent: 'center', marginTop: 12, minHeight: 48, paddingHorizontal: 18 },
  registerButtonText: { color: colors.white, fontSize: 13, fontWeight: '800' },
  verificationWarning: { backgroundColor: colors.primarySoft, borderColor: colors.warning, borderRadius: 14, borderWidth: 1, marginTop: 16, padding: 14 },
  verificationTitle: { color: colors.warning, fontSize: 13, fontWeight: '800' },
  sectionTitle: { color: colors.tealDark, fontSize: 13, fontWeight: '800', marginBottom: 10 },
  patientCard: { alignItems: 'center', backgroundColor: colors.canvas, borderRadius: 13, flexDirection: 'row', marginBottom: 8, padding: 10 },
  selectedPatientCard: { backgroundColor: colors.tealPale, borderColor: colors.tealDark, borderWidth: 1 },
  patientAvatar: { alignItems: 'center', backgroundColor: colors.teal, borderRadius: 18, height: 36, justifyContent: 'center', width: 36 },
  patientAvatarText: { color: colors.white, fontSize: 14, fontWeight: '800' },
  patientName: { color: colors.ink, flex: 1, fontSize: 12, fontWeight: '700', marginLeft: 10 },
  patientId: { color: colors.muted, fontSize: 9 },
  fieldLabel: { color: colors.muted, fontSize: 12, fontWeight: '700', marginBottom: 8, marginTop: 12 },
  dateStrip: { flexGrow: 0, marginHorizontal: -2 },
  dateChip: { alignItems: 'center', backgroundColor: colors.canvas, borderColor: colors.line, borderRadius: 13, borderWidth: 1, marginHorizontal: 3, minWidth: 68, paddingHorizontal: 10, paddingVertical: 10 },
  dateChipSelected: { backgroundColor: colors.teal, borderColor: colors.teal },
  dateWeekday: { color: colors.muted, fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },
  dateDay: { color: colors.ink, fontSize: 12, fontWeight: '800', marginTop: 4, textTransform: 'capitalize' },
  dateSelectedText: { color: colors.white },
  timeChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  timeChip: { alignItems: 'center', backgroundColor: colors.canvas, borderColor: colors.line, borderRadius: 12, borderWidth: 1, justifyContent: 'center', minHeight: 42, minWidth: 68, paddingHorizontal: 10 },
  timeChipSelected: { backgroundColor: colors.primarySoft, borderColor: colors.teal },
  timeText: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  timeTextSelected: { color: colors.tealDark },
  durationStepper: { alignItems: 'center', alignSelf: 'flex-start', backgroundColor: colors.canvas, borderColor: colors.line, borderRadius: 13, borderWidth: 1, flexDirection: 'row', gap: 17, minHeight: 48, paddingHorizontal: 8 },
  durationButton: { alignItems: 'center', borderRadius: 12, height: 40, justifyContent: 'center', width: 40 },
  durationButtonText: { color: colors.tealDark, fontSize: 24, fontWeight: '700' },
  durationText: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  label: { color: colors.muted, fontSize: 10, fontWeight: '700', marginBottom: 5, marginTop: 8 },
  input: { backgroundColor: colors.canvas, borderRadius: 10, color: colors.ink, fontSize: 11, paddingHorizontal: 11, paddingVertical: 10 },
  multilineInput: { minHeight: 88, textAlignVertical: 'top' },
  row: { flexDirection: 'row', gap: 9 },
  rowCompact: { flexDirection: 'column', gap: 0 },
  field: { flex: 1 },
  helper: { color: colors.muted, fontSize: 9, lineHeight: 13, marginTop: 7 },
  validationError: { color: colors.error, fontSize: 12, marginTop: 6 },
  rateDisplay: { borderTopColor: colors.line, borderTopWidth: 1, marginTop: 12, paddingTop: 12 },
  rateValue: { color: colors.tealDark, fontSize: 15, fontWeight: '800', marginTop: 4 },
  caregiverCard: { alignItems: 'center', backgroundColor: colors.canvas, borderRadius: 13, flexDirection: 'row', padding: 10 },
  caregiverRateBlock: { alignItems: 'flex-end', gap: 5 },
  caregiverRate: { color: colors.tealDark, fontSize: 11, fontWeight: '800' },
  verifiedBadge: { color: colors.success, fontSize: 10, fontWeight: '800' },
  summary: { backgroundColor: colors.tealPale, borderRadius: 18, marginTop: 18, padding: 14 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 7 },
  summaryLabel: { color: colors.muted, fontSize: 11 },
  summaryValue: { color: colors.ink, fontSize: 11, fontWeight: '700' },
  summaryTotal: { color: colors.tealDark, fontSize: 14, fontWeight: '800' },
  paymentAmount: { color: colors.ink, fontSize: 13, fontWeight: '800', marginTop: 10 },
  receiptCard: { backgroundColor: colors.tealPale, borderRadius: 13, marginTop: 14, padding: 12 },
  receiptTitle: { color: colors.tealDark, fontSize: 13, fontWeight: '800', marginBottom: 8 },
  receiptLine: { color: colors.ink, fontSize: 11, lineHeight: 18 },
  shareReceiptButton: { alignItems: 'center', backgroundColor: colors.teal, borderRadius: 10, justifyContent: 'center', marginTop: 10, minHeight: 44 },
  shareReceiptText: { color: colors.white, fontSize: 11, fontWeight: '800' },
  bottom: { alignItems: 'center', backgroundColor: colors.surface, borderTopColor: colors.line, borderTopWidth: 1, flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 10 },
  stepBackButton: { alignItems: 'center', borderColor: colors.line, borderRadius: 14, borderWidth: 1, justifyContent: 'center', minHeight: 48, minWidth: 84, paddingHorizontal: 12 },
  stepBackText: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  submitButton: { alignSelf: 'stretch', borderRadius: 14, flex: 1 },
  submitText: { color: colors.white, fontSize: 13, fontWeight: '800' },
}));
