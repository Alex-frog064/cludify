import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { useState } from 'react';
import { View } from 'react-native';
import { confirmarPago, crearPaymentIntent } from '../api/auth';
import { AppButton } from './AppButton';

type Props = {
  servicioId: number;
  token: string;
  publishableKey: string;
  busy: boolean;
  onPaid: () => void;
  onPending: (status: string) => void;
  onError: (message: string) => void;
  onBusyChange: (busy: boolean) => void;
};

type PaymentIntent = {
  client_secret: string;
  payment_intent_id: string;
  estado_pago: string;
};

function WebPaymentForm({
  servicioId,
  token,
  busy,
  intent,
  onPaid,
  onPending,
  onError,
  onBusyChange,
}: Omit<Props, 'publishableKey'> & { intent: PaymentIntent }) {
  const stripe = useStripe();
  const elements = useElements();

  const confirm = async () => {
    onError('');
    onBusyChange(true);
    try {
      if (!stripe || !elements) throw new Error('El formulario de pago todavía está cargando.');
      const submitted = await elements.submit();
      if (submitted.error) {
        throw new Error(submitted.error.message || 'Revisa los datos de pago.');
      }

      const result = await stripe.confirmPayment({
        elements,
        confirmParams: { return_url: window.location.href },
        redirect: 'if_required',
      });
      if (result.error) {
        throw new Error(result.error.message || 'No se pudo completar el pago.');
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
    <View>
      <PaymentElement />
      <AppButton
        disabled={busy}
        label="Confirmar pago"
        loading={busy}
        onPress={() => { void confirm(); }}
        style={{ marginTop: 12 }}
      />
    </View>
  );
}

export function StripeCheckoutButton(props: Props) {
  const [intent, setIntent] = useState<PaymentIntent | null>(null);
  const [stripePromise] = useState(() => loadStripe(props.publishableKey));

  const startPayment = async () => {
    props.onError('');
    props.onBusyChange(true);
    try {
      const created = await crearPaymentIntent(props.servicioId, undefined, props.token);
      if (created.estado_pago === 'pagado') {
        props.onPaid();
        return;
      }
      setIntent(created);
    } catch (error) {
      props.onError(error instanceof Error ? error.message : 'No se pudo iniciar el pago.');
    } finally {
      props.onBusyChange(false);
    }
  };

  if (!intent) {
    return (
      <AppButton
        disabled={!props.token || props.busy}
        label="Pagar ahora con Stripe"
        loading={props.busy}
        onPress={() => { void startPayment(); }}
        style={{ marginTop: 12 }}
      />
    );
  }

  return (
    <Elements
      stripe={stripePromise}
      options={{
        clientSecret: intent.client_secret,
        appearance: { theme: 'stripe' },
      }}
    >
      <WebPaymentForm {...props} intent={intent} />
    </Elements>
  );
}

export type { Props as StripeCheckoutButtonProps };
