import { AppButton } from './AppButton';

type Props = {
  token: string;
  onAdded: () => void;
  onError: (message: string) => void;
};

export function PaymentMethodSheet(_props: Props) {
  return (
    <AppButton
      disabled
      label="Agregar tarjeta (solo disponible en la app móvil)"
      onPress={() => undefined}
    />
  );
}
