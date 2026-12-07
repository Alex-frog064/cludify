const API_BASE = 'https://qualify-mo00.onrender.com/api';
const REQUEST_TIMEOUT_MS = 15000;
const SLOW_REQUEST_MS = 5000;

export type PagoJson = Record<string, unknown>;

export class PagoApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'PagoApiError';
  }
}

let unauthorizedHandler: (() => void) | undefined;

export function setPagosUnauthorizedHandler(handler?: () => void) {
  unauthorizedHandler = handler;
}

export function notifyPagosUnauthorized() {
  unauthorizedHandler?.();
}

function getHumanError(status: number, data: unknown) {
  const record = data && typeof data === 'object' ? data as Record<string, unknown> : {};
  const detail = typeof record.detalle === 'string' ? record.detalle : '';
  const message = typeof record.error === 'string' ? record.error : '';

  if (status === 401) return 'Tu sesión venció. Inicia sesión nuevamente.';
  if (status === 403) return 'Solo un administrador puede realizar esta acción.';
  if (status === 404) return 'No se encontró el perfil de cuidador solicitado.';
  if (status === 422) return detail || message || 'Revisa los datos e inténtalo de nuevo.';
  if (status >= 500) return 'El servidor tuvo un problema. Inténtalo de nuevo en un momento.';
  return detail || message || 'No se pudo completar la solicitud de pago.';
}

async function parseResponse(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

async function request(path: string, token: string, onSlow?: () => void, method = 'GET'): Promise<PagoJson> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const slowTimer = setTimeout(() => onSlow?.(), SLOW_REQUEST_MS);
    try {
      const response = await fetch(`${API_BASE}${path}`, {
        method,
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      const data = await parseResponse(response);
      if (!response.ok) {
        if (response.status === 401) notifyPagosUnauthorized();
        throw new PagoApiError(getHumanError(response.status, data), response.status);
      }
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        throw new Error('El servidor devolvió una respuesta de pagos con formato inesperado.');
      }
      return data as PagoJson;
    } catch (error) {
      if (error instanceof PagoApiError) throw error;
      const isRetryable = error instanceof TypeError || (error instanceof Error && error.name === 'AbortError');
      if (!isRetryable || attempt === 1) {
        if (error instanceof Error && error.name === 'AbortError') {
          throw new Error('El servidor tardó demasiado. Inténtalo de nuevo.');
        }
        if (error instanceof TypeError) {
          throw new Error('No se pudo conectar con el servidor. Verifica tu conexión.');
        }
        throw error;
      }
    } finally {
      clearTimeout(timeout);
      clearTimeout(slowTimer);
    }
  }
  throw new Error('No se pudo completar la solicitud de pago.');
}

export function getCuidadorResumen(token: string, onSlow?: () => void) {
  return request('/pagos/cuidador/resumen', token, onSlow);
}

export function getAdminResumen(token: string, onSlow?: () => void) {
  return request('/pagos/admin/resumen', token, onSlow);
}

export function liquidarCuidador(cuidadorId: number, token: string) {
  if (!Number.isInteger(cuidadorId) || cuidadorId < 1) {
    throw new Error('El identificador del cuidador no es válido.');
  }
  return request(`/pagos/admin/liquidar-cuidador/${cuidadorId}`, token, undefined, 'POST');
}
