import { notifyPagosUnauthorized } from './pagos';
import { getServicios } from './auth';

const API_BASE = 'https://qualify-mo00.onrender.com/api';
const REQUEST_TIMEOUT_MS = 20000;
const SLOW_REQUEST_MS = 5000;

export type NotificacionApi = {
  id: number;
  tipo: string;
  titulo: string;
  cuerpo: string;
  datos: Record<string, unknown>;
  leida_en: string | null;
  creado_en: string;
};

async function request<T>(
  path: string,
  token: string,
  method = 'GET',
  body?: unknown,
  onSlow?: () => void,
): Promise<T> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const slowTimer = setTimeout(() => onSlow?.(), SLOW_REQUEST_MS);
    try {
      const response = await fetch(`${API_BASE}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: controller.signal,
      });

      const text = await response.text();
      let data: unknown = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = text;
      }

      if (!response.ok) {
        if (response.status === 401) notifyPagosUnauthorized();
        const record = data && typeof data === 'object' ? data as Record<string, unknown> : {};
        throw new Error(typeof record.error === 'string' ? record.error : 'No se pudo completar la solicitud.');
      }
      return data as T;
    } catch (error) {
      const retryable = error instanceof TypeError || (error instanceof Error && error.name === 'AbortError');
      if (!retryable || attempt === 1) {
        if (error instanceof Error && error.name === 'AbortError') {
          throw new Error('El servidor tardó demasiado. Inténtalo nuevamente.');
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
  throw new Error('No se pudo completar la solicitud.');
}

export async function getNotificaciones(token: string, onSlow?: () => void) {
  const slowTimer = setTimeout(() => onSlow?.(), SLOW_REQUEST_MS);
  try {
    const servicios = await getServicios(token);
    return servicios.map((servicio): NotificacionApi => {
      const id = Number(servicio.id);
      const aceptado = servicio.aceptado_por_cuidador === true;
      const pagado = servicio.estado_pago === 'pagado' || servicio.estado_pago === 'liquidado';
      return {
        id,
        tipo: pagado ? 'pago_recibido' : aceptado ? 'servicio_aceptado' : 'servicio_solicitado',
        titulo: pagado ? 'Pago confirmado' : aceptado ? 'Solicitud aceptada' : 'Solicitud pendiente',
        cuerpo: pagado
          ? `El pago del servicio #${id} fue confirmado.`
          : aceptado
            ? `El cuidador aceptó el servicio #${id}. Ya puedes continuar al pago.`
            : `La solicitud #${id} está esperando la respuesta del cuidador.`,
        datos: { servicio_id: id, derivada: true },
        leida_en: null,
        creado_en: String(servicio.creado_en ?? servicio.inicio ?? new Date().toISOString()),
      };
    });
  } finally {
    clearTimeout(slowTimer);
  }
}

export function marcarNotificacionLeida(id: number, token: string) {
  return request<{ id: number; leida_en: string | null }>(`/notificaciones/${id}/leida`, token, 'PUT', {});
}

export function registrarTokenPush(
  expoPushToken: string,
  plataforma: 'ios' | 'android',
  token: string,
  preferencias: { care: boolean; messages: boolean; updates: boolean },
) {
  return request<{ mensaje: string }>('/notificaciones/dispositivos/push-token', token, 'POST', {
    expo_push_token: expoPushToken,
    plataforma,
    preferencias,
  });
}

export function eliminarTokenPush(expoPushToken: string, token: string) {
  return request<{ mensaje: string }>('/notificaciones/dispositivos/push-token', token, 'DELETE', {
    expo_push_token: expoPushToken,
  });
}
