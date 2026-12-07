import { StripeProvider, useStripe } from '@stripe/stripe-react-native';
import { View } from 'react-native';
import { confirmarPago, crearPaymentIntent } from '../api/auth';
import { AppButton } from './AppButton';
import type { StripeCheckoutButtonProps } from './StripeCheckoutButton';

function StripeCheckoutButtonContent({
  servicioId,
  token,
  busy,
  onPaid,
  onPending,
  onError,
  onBusyChange,
}: Omit<StripeCheckoutButtonProps, 'publishableKey'>) {
  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  const pay = async () => {
    onError('');
    onBusyChange(true);
    try {
      const intent = await crearPaymentIntent(servicioId, undefined, token);
      if (intent.estado_pago === 'pagado') {
        onPaid();
        return;
      }

      const initialized = await initPaymentSheet({
        merchantDisplayName: 'Qualify',
        paymentIntentClientSecret: intent.client_secret,
      });
      if (initialized.error) {
        throw new Error('No pudimos preparar el formulario de pago. Inténtalo nuevamente.');
      }

      const presented = await presentPaymentSheet();
      if (presented.error) {
        if (presented.error.code.toLowerCase().includes('cancel')) return;
        throw new Error('No se pudo completar el pago. Revisa tu método de pago e inténtalo de nuevo.');
      }

      const confirmation = await confirmarPago(servicioId, intent.payment_intent_id, token);
      onPending(confirmation.estado_pago);
      if (confirmation.estado_pago === 'pagado') onPaid();
      else onError('Stripe está verificando el pago. El estado se actualizará en cuanto se confirme.');
    } catch (error) {
      onError(error instanceof Error ? error.message : 'No se pudo procesar el pago.');
    } finally {
      onBusyChange(false);
    }
  };

  return (
    <AppButton
      disabled={!token || busy}
      label="Pagar ahora con Stripe"
      loading={busy}
      onPress={() => { void pay(); }}
      style={{ marginTop: 12 }}
    />
  );
}

export function StripeCheckoutButton(props: StripeCheckoutButtonProps) {
  return (
    <View>
      <StripeProvider publishableKey={props.publishableKey} urlScheme="qualify">
        <StripeCheckoutButtonContent {...props} />
      </StripeProvider>
    </View>
  );
}
