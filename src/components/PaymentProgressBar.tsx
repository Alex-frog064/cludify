import { StyleSheet, View } from 'react-native';
import { LocalizedText as Text } from './LocalizedText';
import { colors, createThemedStyles } from '../theme';

export type EstadoPago = 'pendiente' | 'en_proceso' | 'pagado' | 'liquidado' | 'cancelado' | string;

const PASOS = [
  { key: 'pendiente', label: 'Pendiente' },
  { key: 'en_proceso', label: 'En proceso' },
  { key: 'pagado', label: 'Pagado' },
  { key: 'liquidado', label: 'Liquidado' },
];

export function PaymentProgressBar({ estado }: { estado?: EstadoPago }) {
  const actual = (estado || 'pendiente').toLowerCase();

  if (actual === 'cancelado') {
    return (
      <View style={styles.wrap}>
        <View style={styles.track}>
          <View style={[styles.fill, styles.fillCancelled, { width: '100%' }]} />
        </View>
        <Text style={styles.cancelledText}>Pago cancelado</Text>
      </View>
    );
  }

  const idx = PASOS.findIndex((p) => p.key === actual);
  const stepIndex = idx === -1 ? 0 : idx;
  const widthPct = `${Math.round(((stepIndex + 1) / PASOS.length) * 100)}%` as `${number}%`;

  return (
    <View style={styles.wrap}>
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            stepIndex === 0 && styles.fillPending,
            stepIndex === 1 && styles.fillProcessing,
            stepIndex === 2 && styles.fillPaid,
            stepIndex === 3 && styles.fillSettled,
            { width: widthPct },
          ]}
        />
      </View>
      <View style={styles.labelsRow}>
        {PASOS.map((paso, i) => (
          <Text key={paso.key} style={[styles.stepLabel, i <= stepIndex && styles.stepLabelActive]}>
            {paso.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = createThemedStyles(() =>
  StyleSheet.create({
    wrap: { marginTop: 8, width: '100%' },
    track: {
      backgroundColor: colors.line,
      borderRadius: 999,
      height: 7,
      overflow: 'hidden',
      width: '100%',
    },
    fill: { borderRadius: 999, height: '100%' },
    fillPending: { backgroundColor: '#94a3b8' },
    fillProcessing: { backgroundColor: '#f59e0b' },
    fillPaid: { backgroundColor: colors.teal },
    fillSettled: { backgroundColor: '#16a34a' },
    fillCancelled: { backgroundColor: '#dc2626' },
    labelsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 5,
    },
    stepLabel: { color: colors.muted, fontSize: 10 },
    stepLabelActive: { color: colors.ink, fontWeight: '700' },
    cancelledText: { color: '#dc2626', fontSize: 11, fontWeight: '700', marginTop: 4 },
  })
);
