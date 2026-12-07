import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  useWindowDimensions,
  View,
  StyleSheet,
} from 'react-native';
import { ArrowLeft, Eye, EyeOff, RefreshCw, WalletCards } from 'lucide-react-native';
import { LocalizedText as Text } from '../components/LocalizedText';
import { getServicios } from '../api/auth';
import { PagoJson } from '../api/pagos';
import { useCuidadorResumen } from '../hooks/usePagos';
import { colors, createThemedStyles, radii, shadows, spacing } from '../theme';
import { Servicio, UserAccount } from '../types';
import { mapServicio } from '../utils/servicio';

type Props = {
  user: UserAccount;
  active: boolean;
  onBack: () => void;
};

function readAmount(data: PagoJson | null, keys: string[]) {
  if (!data) return null;
  for (const key of keys) {
    const value = data[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) return Number(value);
  }
  return null;
}

function readDate(data: PagoJson | null) {
  if (!data) return null;
  for (const key of ['proximo_pago_fecha', 'proximo_pago', 'fecha_proximo_pago']) {
    const value = data[key];
    if (typeof value === 'string' && value.trim()) return value;
  }
  return null;
}

function dateFromApi(value: string) {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (dateOnly) {
    return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function daysUntil(value: string) {
  const date = dateFromApi(value);
  if (!date) return null;
  const payoutDay = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const today = new Date();
  const localToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  return Math.max(0, Math.ceil((payoutDay - localToday) / 86400000));
}

function money(value: number | null) {
  if (value === null) return '—';
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(value);
}

function netServiceAmount(service: Servicio) {
  const total = Number(service.total);
  const rate = Number(service.comision);
  if (!Number.isFinite(total)) return null;
  const commissionRate = Number.isFinite(rate) && rate > 0 && rate <= 100 ? rate : 5;
  return total * (1 - commissionRate / 100);
}

function localDate(value?: string | null) {
  if (!value) return 'Fecha pendiente';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Fecha pendiente';
  return date.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function CaregiverEarningsScreen({ user, active, onBack }: Props) {
  const { width } = useWindowDimensions();
  const compact = width < 430;
  const resumen = useCuidadorResumen(user.token ?? '', active);
  const [services, setServices] = useState<Servicio[]>([]);
  const [servicesError, setServicesError] = useState('');
  const [servicesLoading, setServicesLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const caregiverId = user.caregiverProfile?.apiId;

  const accrued = readAmount(resumen.data, [
    'acumulado_por_cobrar',
    'dinero_acumulado_por_cobrar',
    'monto_acumulado_por_cobrar',
    'total_por_cobrar',
  ]);
  const paidOut = readAmount(resumen.data, ['total_liquidado', 'monto_liquidado', 'total_pagado']);
  const payoutDate = readDate(resumen.data);

  const loadServices = useCallback(async () => {
    if (!active || !user.token) return;
    try {
      const response = await getServicios(user.token);
      const rows = response
        .map(mapServicio)
        .filter((service) => caregiverId === undefined || service.cuidador_id === caregiverId)
        .sort((a, b) => new Date(b.inicio).getTime() - new Date(a.inicio).getTime());
      setServices(rows);
      setServicesError('');
    } catch (error) {
      setServicesError(error instanceof Error ? error.message : 'No se pudo cargar el historial de servicios.');
    } finally {
      setServicesLoading(false);
    }
  }, [active, caregiverId, user.token]);

  useEffect(() => {
    void Promise.resolve().then(loadServices);
  }, [loadServices, refreshKey]);

  useEffect(() => {
    if (!active) return undefined;
    const interval = setInterval(() => { void loadServices(); }, 45000);
    return () => clearInterval(interval);
  }, [active, loadServices]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([resumen.refetch(), loadServices()]);
    setRefreshing(false);
  };

  const history = useMemo(
    () => services.filter((service) => service.estado_pago === 'pagado' || service.estado_pago === 'liquidado'),
    [services],
  );
  const retry = () => {
    setServicesLoading(true);
    setRefreshKey((key) => key + 1);
    void resumen.refetch();
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable accessibilityLabel="Volver al panel" accessibilityRole="button" onPress={onBack} style={styles.back}>
          <ArrowLeft color={colors.ink} size={22} />
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>PAGOS</Text>
          <Text style={styles.title}>Mis ganancias</Text>
        </View>
        <Pressable accessibilityLabel={hidden ? 'Mostrar saldo' : 'Ocultar saldo'} accessibilityRole="button" onPress={() => setHidden((value) => !value)} style={styles.eye}>
          {hidden ? <EyeOff color={colors.muted} size={21} /> : <Eye color={colors.muted} size={21} />}
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { maxWidth: width > 900 ? 900 : 760 }]}
        refreshControl={<RefreshControl onRefresh={() => { void onRefresh(); }} refreshing={refreshing} tintColor={colors.teal} />}
        showsVerticalScrollIndicator={false}
      >
        {resumen.loading && !resumen.data ? (
          <View accessibilityLabel="Cargando ganancias" style={styles.loadingCard}>
            <ActivityIndicator color={colors.teal} size="large" />
            <View style={styles.skeletonLine} />
            <View style={[styles.skeletonLine, styles.shortSkeleton]} />
          </View>
        ) : resumen.error && !resumen.data ? (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle}>{resumen.errorStatus === 404 ? 'Completa tu perfil de cuidador para ver tus pagos' : 'No pudimos cargar tus ganancias'}</Text>
            <Text style={styles.stateCopy}>{resumen.error}</Text>
            <Pressable accessibilityRole="button" onPress={retry} style={styles.retryButton}>
              <RefreshCw color={colors.white} size={17} />
              <Text style={styles.retryText}>Reintentar</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {resumen.slow && (
              <Text accessibilityLiveRegion="polite" style={styles.connecting}>Conectando con el servidor, un momento...</Text>
            )}
            {resumen.newPaymentAmount !== null && (
              <View accessibilityLiveRegion="polite" style={styles.newPayment}>
                <Text style={styles.newPaymentText}>Nuevo pago recibido: +{money(resumen.newPaymentAmount)}</Text>
              </View>
            )}
            <View style={[styles.cardsRow, compact && styles.cardsStack]}>
              <View style={[styles.balanceCard, styles.primaryCard]}>
                <WalletCards color={colors.white} size={24} />
                <Text style={styles.cardLabel}>Dinero acumulado por cobrar</Text>
                <Text style={styles.balanceAmount}>{hidden ? '••••••' : money(accrued)}</Text>
              </View>
              <View style={[styles.balanceCard, styles.secondaryCard]}>
                <Text style={styles.cardLabelSecondary}>Total liquidado</Text>
                <Text style={styles.paidAmount}>{hidden ? '••••••' : money(paidOut)}</Text>
                <Text style={styles.cardFootnote}>Pagos que ya recibiste</Text>
              </View>
            </View>
            {(accrued === null || paidOut === null) && (
              <Text style={styles.contractNote}>
                El servidor respondió, pero no se identificaron los campos del resumen. Comparte un ejemplo JSON 200 para ajustar el mapeo sin adivinar.
              </Text>
            )}
            <View style={styles.payoutCard}>
              <Text style={styles.payoutLabel}>PRÓXIMO PAGO</Text>
              <Text style={styles.payoutDate}>
                {payoutDate && dateFromApi(payoutDate)
                  ? `Martes ${dateFromApi(payoutDate)!.toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}`
                  : 'Fecha no disponible en la respuesta'}
              </Text>
              {payoutDate && daysUntil(payoutDate) !== null && (
                <Text style={styles.payoutCountdown}>
                  {daysUntil(payoutDate) === 0 ? 'Es hoy' : `Faltan ${daysUntil(payoutDate)} ${daysUntil(payoutDate) === 1 ? 'día' : 'días'}`}
                </Text>
              )}
            </View>
            <View style={styles.infoCard}>
              <Text style={styles.infoText}>Los pagos se liquidan cada martes. Se descuenta una comisión de plataforma del 5%.</Text>
            </View>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Historial de servicios</Text>
                <Text style={styles.sectionSubtitle}>Montos netos después de comisión</Text>
              </View>
              {servicesLoading && <ActivityIndicator color={colors.teal} />}
            </View>
            {!!servicesError && <Text style={styles.inlineError}>{servicesError}</Text>}
            {!servicesLoading && !servicesError && history.length === 0 ? (
              <View style={styles.emptyCard}>
                <WalletCards color={colors.muted} size={26} />
                <Text style={styles.emptyTitle}>Aún no tienes ganancias</Text>
                <Text style={styles.emptyCopy}>Completa tu primer servicio para ver aquí tus pagos.</Text>
              </View>
            ) : history.map((service) => (
              <View key={service.id} style={styles.serviceRow}>
                <View style={styles.serviceCopy}>
                  <Text style={styles.serviceTitle}>{service.abuelo_nombre ?? `Servicio #${service.id}`}</Text>
                  <Text style={styles.serviceDate}>{localDate(service.inicio)}</Text>
                </View>
                <View style={styles.serviceAmountBlock}>
                  <Text style={styles.serviceAmount}>{hidden ? '••••' : money(netServiceAmount(service))}</Text>
                  <Text style={[styles.paymentChip, service.estado_pago === 'liquidado' ? styles.liquidated : styles.pending]}>
                    {service.estado_pago === 'liquidado' ? 'Liquidado' : 'Por cobrar'}
                  </Text>
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  screen: { backgroundColor: colors.canvas, flex: 1 },
  header: { alignItems: 'center', borderBottomColor: colors.line, borderBottomWidth: 1, flexDirection: 'row', gap: 12, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  back: { alignItems: 'center', borderRadius: radii.pill, height: 48, justifyContent: 'center', width: 48 },
  headerCopy: { flex: 1 },
  eyebrow: { color: colors.teal, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  title: { color: colors.ink, fontSize: 20, fontWeight: '800', marginTop: 2 },
  eye: { alignItems: 'center', height: 48, justifyContent: 'center', width: 48 },
  content: { alignSelf: 'center', gap: spacing.md, padding: spacing.md, width: '100%' },
  loadingCard: { alignItems: 'center', backgroundColor: colors.surface, borderRadius: radii.card, gap: 16, minHeight: 180, justifyContent: 'center', padding: spacing.lg },
  skeletonLine: { backgroundColor: colors.line, borderRadius: 8, height: 16, width: '65%' },
  shortSkeleton: { width: '40%' },
  stateCard: { alignItems: 'center', backgroundColor: colors.surface, borderRadius: radii.card, gap: spacing.sm, padding: spacing.lg },
  stateTitle: { color: colors.ink, fontSize: 18, fontWeight: '800', textAlign: 'center' },
  stateCopy: { color: colors.muted, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  retryButton: { alignItems: 'center', backgroundColor: colors.teal, borderRadius: radii.button, flexDirection: 'row', gap: spacing.xs, justifyContent: 'center', marginTop: spacing.sm, minHeight: 48, paddingHorizontal: spacing.lg },
  retryText: { color: colors.white, fontSize: 14, fontWeight: '700' },
  connecting: { color: colors.warning, fontSize: 13, textAlign: 'center' },
  newPayment: { backgroundColor: '#DCFCE7', borderRadius: radii.input, padding: spacing.sm },
  newPaymentText: { color: '#166534', fontSize: 14, fontWeight: '700', textAlign: 'center' },
  cardsRow: { flexDirection: 'row', gap: spacing.sm },
  cardsStack: { flexDirection: 'column' },
  balanceCard: { borderRadius: radii.card, flex: 1, gap: spacing.xs, minHeight: 138, padding: spacing.md, ...shadows.card },
  primaryCard: { backgroundColor: colors.success },
  secondaryCard: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, justifyContent: 'center' },
  cardLabel: { color: colors.white, fontSize: 13, fontWeight: '600' },
  balanceAmount: { color: colors.white, fontSize: 25, fontWeight: '800', marginTop: 'auto' },
  cardLabelSecondary: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  paidAmount: { color: colors.success, fontSize: 23, fontWeight: '800', marginTop: spacing.xs },
  cardFootnote: { color: colors.muted, fontSize: 12 },
  contractNote: { backgroundColor: colors.primarySoft, borderRadius: radii.input, color: colors.textSecondary, fontSize: 13, lineHeight: 19, padding: spacing.sm },
  payoutCard: { backgroundColor: colors.primarySoft, borderColor: colors.primary, borderRadius: radii.card, borderWidth: 1, padding: spacing.md },
  payoutLabel: { color: colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  payoutDate: { color: colors.ink, fontSize: 19, fontWeight: '800', marginTop: spacing.xs },
  payoutCountdown: { color: colors.muted, fontSize: 13, marginTop: spacing.xs },
  infoCard: { backgroundColor: colors.surface, borderRadius: radii.input, padding: spacing.md },
  infoText: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  sectionHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
  sectionTitle: { color: colors.ink, fontSize: 18, fontWeight: '800' },
  sectionSubtitle: { color: colors.muted, fontSize: 12, marginTop: 3 },
  inlineError: { color: colors.error, fontSize: 13, lineHeight: 19 },
  emptyCard: { alignItems: 'center', backgroundColor: colors.surface, borderRadius: radii.card, gap: spacing.xs, padding: spacing.lg },
  emptyTitle: { color: colors.ink, fontSize: 16, fontWeight: '700', marginTop: spacing.xs },
  emptyCopy: { color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: 'center' },
  serviceRow: { alignItems: 'center', backgroundColor: colors.surface, borderRadius: radii.input, flexDirection: 'row', gap: spacing.sm, justifyContent: 'space-between', padding: spacing.md },
  serviceCopy: { flex: 1 },
  serviceTitle: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  serviceDate: { color: colors.muted, fontSize: 12, marginTop: spacing.xs },
  serviceAmountBlock: { alignItems: 'flex-end', gap: spacing.xs },
  serviceAmount: { color: colors.success, fontSize: 15, fontWeight: '800' },
  paymentChip: { borderRadius: radii.pill, fontSize: 11, fontWeight: '700', overflow: 'hidden', paddingHorizontal: spacing.sm, paddingVertical: 4 },
  liquidated: { backgroundColor: '#DCFCE7', color: '#166534' },
  pending: { backgroundColor: '#FEF3C7', color: '#92400E' },
}));
