import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  getAdminResumen,
  getCuidadorResumen,
  liquidarCuidador,
  PagoApiError,
  PagoJson,
} from '../api/pagos';

type SummaryState = {
  data: PagoJson | null;
  error: string;
  errorStatus: number | null;
  loading: boolean;
  refreshing: boolean;
  slow: boolean;
  newPaymentAmount: number | null;
};

const listeners = new Set<() => void>();

function invalidatePagos() {
  listeners.forEach((listener) => listener());
}

function useResumen(token: string, active: boolean, admin: boolean) {
  const [state, setState] = useState<SummaryState>({
    data: null,
    error: '',
    errorStatus: null,
    loading: true,
    refreshing: false,
    slow: false,
    newPaymentAmount: null,
  });
  const inFlight = useRef(false);
  const previousAccrued = useRef<number | null>(null);

  const refetch = useCallback(async (refreshing = false) => {
    if (!token || inFlight.current) return;
    inFlight.current = true;
    setState((current) => ({
      ...current,
      error: '',
      errorStatus: null,
      loading: current.data === null && !refreshing,
      refreshing,
      slow: false,
    }));
    try {
      const onSlow = () => setState((current) => ({ ...current, slow: true }));
      const data = admin
        ? await getAdminResumen(token, onSlow)
        : await getCuidadorResumen(token, onSlow);
      const currentAccrued = !admin
        ? ['acumulado_por_cobrar', 'dinero_acumulado_por_cobrar', 'monto_acumulado_por_cobrar', 'total_por_cobrar']
          .map((key) => data[key])
          .map((value) => typeof value === 'number' ? value : Number(value))
          .find((value) => Number.isFinite(value))
        : undefined;
      const newPaymentAmount = currentAccrued !== undefined
        && previousAccrued.current !== null
        && currentAccrued > previousAccrued.current
        ? currentAccrued - previousAccrued.current
        : null;
      if (currentAccrued !== undefined) previousAccrued.current = currentAccrued;
      setState({
        data,
        error: '',
        errorStatus: null,
        loading: false,
        refreshing: false,
        slow: false,
        newPaymentAmount,
      });
      if (newPaymentAmount !== null) {
        setTimeout(() => setState((current) => ({ ...current, newPaymentAmount: null })), 5000);
      }
    } catch (error) {
      setState((current) => ({
        ...current,
        error: error instanceof Error ? error.message : 'No se pudo cargar el resumen de pagos.',
        errorStatus: error instanceof PagoApiError ? error.status : null,
        loading: false,
        refreshing: false,
        slow: false,
        newPaymentAmount: current.newPaymentAmount,
      }));
    } finally {
      inFlight.current = false;
    }
  }, [admin, token]);

  useEffect(() => {
    if (!active) return undefined;
    if (!token) {
      setState((current) => ({
        ...current,
        error: 'Necesitas iniciar sesión para consultar tus pagos.',
        errorStatus: 401,
        loading: false,
        refreshing: false,
      }));
      return undefined;
    }
    void refetch();
    const refreshFromCache = () => { void refetch(true); };
    listeners.add(refreshFromCache);
    const interval = setInterval(() => {
      if (AppState.currentState === 'active') void refetch(true);
    }, 45000);
    return () => {
      listeners.delete(refreshFromCache);
      clearInterval(interval);
    };
  }, [active, refetch, token]);

  return { ...state, refetch: () => refetch(true) };
}

export function useCuidadorResumen(token: string, active = true) {
  return useResumen(token, active, false);
}

export function useAdminResumen(token: string, active = true) {
  return useResumen(token, active, true);
}

export function useLiquidarCuidador(token: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<PagoJson | null>(null);

  const mutateAsync = useCallback(async (cuidadorId: number) => {
    if (loading) return null;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const response = await liquidarCuidador(cuidadorId, token);
      setResult(response);
      invalidatePagos();
      return response;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo liquidar al cuidador.';
      setError(message);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [loading, token]);

  return { mutateAsync, loading, error, result };
}
