import { useState } from 'react';
import { StripeProvider, useStripe } from '@stripe/stripe-react-native';
import { crearSetupIntent, getPagosConfig } from '../api/auth';
import { AppButton } from './AppButton';

type Props = {
  token: string;
  onAdded: () => void;
  onError: (message: string) => void;
};

function PaymentMethodSheetContent({ token, onAdded, onError }: Props) {
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const [busy, setBusy] = useState(false);

  const addCard = async () => {
    if (busy) return;
    setBusy(true);
    onError('');
    try {
      const [config, setup] = await Promise.all([
        getPagosConfig(token),
        crearSetupIntent(token),
      ]);
      if (!config.publishableKey || !config.stripeConfigurado) {
        throw new Error('Los pagos no están disponibles en este momento.');
      }

      const initialized = await initPaymentSheet({
        merchantDisplayName: 'Qualify',
        customerId: setup.customer_id,
        setupIntentClientSecret: setup.client_secret,
      });
      if (initialized.error) {
        throw new Error(initialized.error.message || 'No pudimos abrir el formulario de tarjeta.');
      }

      const presented = await presentPaymentSheet();
      if (presented.error) {
        if (presented.error.code.toLowerCase().includes('cancel')) return;
        throw new Error(presented.error.message || 'No se pudo guardar la tarjeta.');
      }
      onAdded();
    } catch (error) {
      onError(error instanceof Error ? error.message : 'No se pudo agregar la tarjeta.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppButton
      disabled={busy}
      label={busy ? 'Preparando Stripe...' : 'Agregar tarjeta'}
      loading={busy}
      onPress={() => { void addCard(); }}
    />
  );
}

export function PaymentMethodSheet(props: Props) {
  const [publishableKey, setPublishableKey] = useState('');
  const [loadingKey, setLoadingKey] = useState(false);

  const openSheet = async () => {
    if (loadingKey) return;
    setLoadingKey(true);
    props.onError('');
    try {
      const config = await getPagosConfig(props.token);
      if (!config.publishableKey || !config.stripeConfigurado) {
        throw new Error('Los pagos no están disponibles en este momento.');
      }
      setPublishableKey(config.publishableKey);
    } catch (error) {
      props.onError(error instanceof Error ? error.message : 'No se pudo conectar con Stripe.');
    } finally {
      setLoadingKey(false);
    }
  };

  if (!publishableKey) {
    return (
      <AppButton
        disabled={loadingKey}
        label={loadingKey ? 'Conectando con Stripe...' : 'Agregar tarjeta'}
        loading={loadingKey}
        onPress={() => { void openSheet(); }}
      />
    );
  }

  return (
    <StripeProvider publishableKey={publishableKey} urlScheme="qualify">
      <PaymentMethodSheetContent {...props} />
    </StripeProvider>
  );
}
