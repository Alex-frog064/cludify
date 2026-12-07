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

export function StripeCheckoutButton(_props: Props) {
  return (
    <AppButton
      disabled
      label="El pago con tarjeta está disponible en la app móvil."
      onPress={() => undefined}
    />
  );
}

export type { Props as StripeCheckoutButtonProps };
