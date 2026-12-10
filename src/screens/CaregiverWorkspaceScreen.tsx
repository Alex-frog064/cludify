import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Image } from 'expo-image';
import { z } from 'zod';
import { Bell, CalendarDays, ChevronRight, Clock3, LogOut, MapPin, ShieldCheck, Trash2, UserRound } from 'lucide-react-native';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View, type ScrollViewInstance, StyleSheet } from 'react-native';
import { LocalizedText as Text, LocalizedTextInput as TextInput } from '../components/LocalizedText';
import { AppButton } from '../components/AppButton';
import { CaregiverTabKey, TabKey } from '../components/BottomTabBar';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { ConsultasChat } from '../components/ConsultasChat';
import { EditableProfileAvatar } from '../components/EditableProfileAvatar';
import { PaymentProgressBar } from '../components/PaymentProgressBar';
import { CaregiverEarningsScreen } from './CaregiverEarningsScreen';
import { FormField } from '../components/FormField';
import { FormNotice } from '../components/FormNotice';
import { OpenStreetMapView } from '../components/OpenStreetMapView';
import { useAppSettings } from '../context/AppSettingsContext';
import { showLocalizedAlert } from '../utils/localizedAlert';
import { aceptarServicio, deleteCuidador, deleteServicio, deleteUsuario, getAbuelos, getConsultas, getCuidadores, getMensajesConsulta, getResumenPagosCuidador, getServicios, rechazarServicio, subirDocumentosVerificacion, subirFotoCuidador, updateCuidador, updateCuidadorDisponible, updateCuidadorUbicacion, updateUsuario, type ResumenPagosCuidador } from '../api/auth';
import { getNotificaciones, marcarNotificacionLeida } from '../api/notificaciones';
import { profilePalette, secondaryColors as colors , createThemedStyles} from '../theme';
import { getCurrentServiceLocation } from '../utils/currentServiceLocation';
import { mapServicio, matchesServicioFilter, matchesServicioSearch, servicioFilters, ServicioFilter } from '../utils/servicio';
import { Coordinates, Servicio, UserAccount } from '../types';

const caregiverProfileEditSchema = z.object({
  name: z.string().trim().min(1, 'Ingresa tu nombre completo.'),
  phone: z.string().regex(/^\d{10}$/, 'El teléfono debe tener exactamente 10 dígitos.'),
  professionalTitle: z.string().trim().min(1, 'Ingresa tu título profesional.'),
  identificationNumber: z.string().regex(/^\d{7,8}$/, 'La cédula debe tener entre 7 y 8 dígitos.'),
  rfc: z.string().regex(/^[A-Za-z0-9]{12,13}$/, 'El RFC debe tener entre 12 y 13 caracteres alfanuméricos.'),
  yearsExperience: z.string().regex(/^\d+$/, 'Ingresa años de experiencia válidos.'),
  hourlyRate: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Ingresa una tarifa válida.').refine((value) => Number(value) > 0, 'La tarifa debe ser mayor que cero.'),
});

type Props = {
  tab: CaregiverTabKey;
  user: UserAccount;
  onSelectTab: (tab: TabKey) => void;
  onSaveLocation: (location: string, coordinates?: Coordinates) => Promise<void> | void;
  onUpdateUser: Dispatch<SetStateAction<UserAccount | null>>;
  onSignOut: (options?: { deactivateAvailability?: boolean }) => void | Promise<void>;
  onOpenConsulta: (consultaId: number) => void;
  onOpenPaciente: (abueloId: number, familiarNombre?: string, consultaId?: number) => void;
  onOpenClient: (familiarId: number, familiarNombre: string, consultaId: number) => void;
  activeUntil?: number | null;
  onAvailabilityChange?: (disponible: boolean) => void;
  onUnreadCountChange?: (count: number) => void;
};

type NotificationCategory = 'Todas' | 'Cuenta' | 'Mensajes' | 'Servicios';
type NotificationItem = {
  id: string;
  serverId?: number;
  readAt?: string | null;
  category: Exclude<NotificationCategory, 'Todas'>;
  icon: string;
  title: string;
  body: string;
  time: string;
  target: TabKey;
  consultaId?: number;
  abueloId?: number;
  familiarId?: number;
  familiarNombre?: string;
};
type ProfileConfirmation = 'discardProfile' | 'removeProfile' | 'deleteAccount';
type ServiceActionKind = 'accept' | 'reject' | 'delete';

const categories: NotificationCategory[] = ['Todas', 'Cuenta', 'Mensajes', 'Servicios'];

function countUnanswered(mensajes: { emisor_id: number; emisor?: { rol?: string } }[], caregiverId: number) {
  let total = 0;
  for (let index = mensajes.length - 1; index >= 0; index -= 1) {
    const mensaje = mensajes[index];
    const rol = mensaje.emisor?.rol;
    if (mensaje.emisor_id === caregiverId || rol === 'cuidador' || rol === 'caregiver') break;
    total += 1;
  }
  return total;
}

function relativeTime(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const minutes = Math.max(0, Math.round((Date.now() - date.getTime()) / 60000));
  if (minutes < 1) return 'ahora';
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  return `hace ${Math.round(hours / 24)} d`;
}

function formatServiceDate(value?: string | null) {
  if (!value) return 'Sin fecha';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function CaregiverWorkspaceScreen({ tab, user, onSelectTab, onSaveLocation, onUpdateUser, onSignOut, onOpenConsulta, onOpenPaciente, onOpenClient, activeUntil, onAvailabilityChange, onUnreadCountChange }: Props) {
  const { language } = useAppSettings();
  const [selectedCategory, setSelectedCategory] = useState<NotificationCategory>('Todas');
  const [readNotifications, setReadNotifications] = useState<string[]>([]);
  const [realNotifications, setRealNotifications] = useState<NotificationItem[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState('');
  const [notificationsSlow, setNotificationsSlow] = useState(false);
  const [notificationsRefreshKey, setNotificationsRefreshKey] = useState(0);
  const [rejectingServiceId, setRejectingServiceId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [earningsVisible, setEarningsVisible] = useState(false);
  const [unansweredCount, setUnansweredCount] = useState(0);
  const [unansweredConsultaIds, setUnansweredConsultaIds] = useState<number[]>([]);
  const [unansweredByConsulta, setUnansweredByConsulta] = useState<Record<number, number>>({});
  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [resumenPagos, setResumenPagos] = useState<ResumenPagosCuidador | null>(null);

  useEffect(() => {
    if (!user.token) return;
    const fetchResumen = () => {
      getResumenPagosCuidador(user.token)
        .then((data) => setResumenPagos(data))
        .catch(() => {});
    };
    fetchResumen();
    const interval = setInterval(fetchResumen, 15000);
    return () => clearInterval(interval);
  }, [user.token, servicios.length, tab]);
  const [serviciosLoading, setServiciosLoading] = useState(false);
  const [servicioError, setServicioError] = useState('');
  const [servicioFilter, setServicioFilter] = useState<ServicioFilter>('todos');
  const [servicioSearch, setServicioSearch] = useState('');
  const [serviceActionInProgress, setServiceActionInProgress] = useState<{ id: number; kind: ServiceActionKind } | null>(null);
  const serviceActionInProgressRef = useRef<{ id: number; kind: ServiceActionKind } | null>(null);
  const [profileEditing, setProfileEditing] = useState(false);
  const [profileConfirmation, setProfileConfirmation] = useState<ProfileConfirmation | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const profileSavingInProgress = useRef(false);
  const [availabilitySaving, setAvailabilitySaving] = useState(false);
  const availabilityUpdateInProgress = useRef(false);
  const [profilePhotoSaving, setProfilePhotoSaving] = useState(false);
  const [locationActionBusy, setLocationActionBusy] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const signOutInProgress = useRef(false);
  const screenMounted = useRef(true);
  const [profileError, setProfileError] = useState('');
  const profileScrollRef = useRef<ScrollViewInstance | null>(null);
  const locationSectionOffset = useRef(0);
  const [ineUri, setIneUri] = useState<string | null>(null);
  const [selfieUri, setSelfieUri] = useState<string | null>(null);
  const [verificationImagePicking, setVerificationImagePicking] = useState<'ine' | 'selfie' | null>(null);
  const verificationImagePickingInProgress = useRef(false);
  const [verificationSaving, setVerificationSaving] = useState(false);
  const verificationSavingInProgress = useRef(false);
  const [verificationError, setVerificationError] = useState('');
  const [verificationSent, setVerificationSent] = useState(false);
  const [profileDraft, setProfileDraft] = useState({
    name: user.name,
    phone: user.phone,
    identificationNumber: user.caregiverProfile?.identificationNumber ?? '',
    rfc: user.caregiverProfile?.rfc ?? '',
    professionalTitle: user.caregiverProfile?.professionalTitle ?? '',
    description: user.caregiverProfile?.description ?? '',
    yearsExperience: String(user.caregiverProfile?.yearsExperience ?? ''),
    hourlyRate: String(user.caregiverProfile?.hourlyRate ?? ''),
    specialties: (user.caregiverProfile?.specialties ?? []).join(', '),
  });
  const caregiverAvailable = !!user.caregiverProfile?.disponible;

  useEffect(() => {
    const apiId = user.caregiverProfile?.apiId;
    if (!caregiverAvailable || !user.caregiverProfile?.verificado || !apiId || !user.token) return;

    let cancelled = false;
    let subscription: Location.LocationSubscription | null = null;

    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted' || cancelled) return;

        subscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: 30000,
            distanceInterval: 20,
          },
          (pos) => {
            if (cancelled) return;
            updateCuidadorUbicacion(
              apiId,
              {
                latitud: pos.coords.latitude,
                longitud: pos.coords.longitude,
                precision_metros: pos.coords.accuracy ?? undefined,
              },
              user.token,
            ).catch(() => {});
          },
        );
      } catch {
        // Silencioso para no interrumpir la pantalla si el GPS falla
      }
    })();

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [caregiverAvailable, user.caregiverProfile?.apiId, user.caregiverProfile?.verificado, user.token]);
  const hasPendingCaregiverAction = signingOut
    || profileSaving
    || verificationSaving
    || verificationImagePicking !== null
    || availabilitySaving
    || profilePhotoSaving
    || locationActionBusy
    || serviceActionInProgress !== null;

  useEffect(() => {
    screenMounted.current = true;
    return () => { screenMounted.current = false; };
  }, []);

  const openLocationSettings = () => {
    profileScrollRef.current?.scrollTo({ y: locationSectionOffset.current, animated: true });
  };

  const performSignOut = async () => {
    if (signOutInProgress.current) return;
    signOutInProgress.current = true;
    setSigningOut(true);
    try {
      await onSignOut();
    } catch (error) {
      if (screenMounted.current) {
        showLocalizedAlert(
          language,
          'No se pudo cerrar sesión',
          error instanceof Error ? error.message : 'Intenta de nuevo.',
        );
      }
    } finally {
      signOutInProgress.current = false;
      if (screenMounted.current) setSigningOut(false);
    }
  };

  const confirmSignOut = () => {
    if (signOutInProgress.current) return;
    showLocalizedAlert(language, 'Cerrar sesión', '¿Quieres cerrar tu sesión?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', style: 'destructive', onPress: () => { void performSignOut(); } },
    ]);
  };

  const toggleAvailability = async () => {
    if (availabilityUpdateInProgress.current || signingOut) return;
    const caregiver = user.caregiverProfile;
    if (!caregiver?.verificado) {
      if (tab !== 'profile') onSelectTab('profile');
      showLocalizedAlert(language, 'Verificación requerida', 'Completa tu verificación desde tu Perfil.');
      return;
    }
    if (!caregiver.apiId) {
      const message = 'No se encontró tu perfil de cuidador en el servidor.';
      setProfileError(message);
      showLocalizedAlert(language, 'No se pudo actualizar disponibilidad', message);
      return;
    }

    const previous = caregiverAvailable;
    const next = !previous;
    availabilityUpdateInProgress.current = true;
    setAvailabilitySaving(true);
    setProfileError('');
    onUpdateUser((current) => current?.email === user.email && current.token === user.token && current.caregiverProfile
      ? { ...current, caregiverProfile: { ...current.caregiverProfile, disponible: next } }
      : current);

    try {
      await updateCuidadorDisponible(caregiver.apiId, next, user.token);
      if (next && user.coordinates?.latitude != null && user.coordinates?.longitude != null) {
        await updateCuidadorUbicacion(
          caregiver.apiId,
          {
            latitud: user.coordinates.latitude,
            longitud: user.coordinates.longitude,
            ...(user.location ? { direccion_formateada: user.location } : {}),
          },
          user.token,
        ).catch(() => {});
      }
      if (screenMounted.current) onAvailabilityChange?.(next);
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : 'No se pudo actualizar disponibilidad. Intenta de nuevo.';
      if (screenMounted.current) {
        setProfileError(message);
        showLocalizedAlert(language, 'No se pudo actualizar disponibilidad', message);
        onUpdateUser((current) => current?.email === user.email && current.token === user.token && current.caregiverProfile
          ? { ...current, caregiverProfile: { ...current.caregiverProfile, disponible: previous } }
          : current);
      }
    } finally {
      availabilityUpdateInProgress.current = false;
      if (screenMounted.current) setAvailabilitySaving(false);
    }
  };

  const pickVerificationImage = async (kind: 'ine' | 'selfie', source: 'camera' | 'library') => {
    if (verificationImagePickingInProgress.current) return;
    verificationImagePickingInProgress.current = true;
    setVerificationImagePicking(kind);
    try {
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          if (screenMounted.current) setVerificationError('Necesitas permiso de cámara para tomar la foto.');
          return;
        }
      }
      const result = source === 'camera'
        ? await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [4, 3], quality: 0.8 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.8 });
      if (result.canceled || !result.assets?.[0]) return;
      if (!screenMounted.current) return;
      if (kind === 'ine') setIneUri(result.assets[0].uri);
      else setSelfieUri(result.assets[0].uri);
      setVerificationError('');
    } catch (e) {
      if (screenMounted.current) {
        setVerificationError(e instanceof Error ? e.message : 'No se pudo seleccionar la imagen.');
      }
    } finally {
      verificationImagePickingInProgress.current = false;
      if (screenMounted.current) setVerificationImagePicking(null);
    }
  };

  const askVerificationImage = (kind: 'ine' | 'selfie') => {
    showLocalizedAlert(
      language,
      kind === 'ine' ? 'Foto de tu INE' : 'Foto de tu selfie',
      'Elige cómo quieres agregar la imagen.',
      [
        { text: 'Tomar foto', onPress: () => { void pickVerificationImage(kind, 'camera'); } },
        { text: 'Elegir de galería', onPress: () => { void pickVerificationImage(kind, 'library'); } },
        { text: 'Cancelar', style: 'cancel' },
      ],
    );
  };

  const submitVerification = async () => {
    if (verificationSavingInProgress.current) return;
    const cuidadorId = user.caregiverProfile?.apiId;
    if (!cuidadorId) {
      setVerificationError('No se encontró tu perfil de cuidador en el servidor.');
      return;
    }
    if (!ineUri || !selfieUri) {
      setVerificationError('Selecciona la foto de tu INE y tu selfie.');
      return;
    }
    verificationSavingInProgress.current = true;
    setVerificationSaving(true);
    setVerificationError('');
    try {
      await subirDocumentosVerificacion(
        cuidadorId,
        { uri: ineUri, name: 'ine.jpg', type: 'image/jpeg' },
        { uri: selfieUri, name: 'selfie.jpg', type: 'image/jpeg' },
        user.token,
      );
      if (!screenMounted.current) return;
      setVerificationSent(true);
      showLocalizedAlert(language, 'Documentos enviados', 'Tu verificación quedó en revisión. No podrás activarte hasta que sea aprobada.');
    } catch (e) {
      if (screenMounted.current) {
        setVerificationError(e instanceof Error ? e.message : 'No se pudieron subir los documentos.');
      }
    } finally {
      verificationSavingInProgress.current = false;
      if (screenMounted.current) setVerificationSaving(false);
    }
  };

  const saveCaregiverProfile = async () => {
    if (profileSavingInProgress.current) return;
    if (!user.id) {
      setProfileError('No se encontró el ID de tu cuenta. Vuelve a iniciar sesión e intenta de nuevo.');
      return;
    }
    if (!user.caregiverProfile) return;
    const validation = caregiverProfileEditSchema.safeParse(profileDraft);
    if (!validation.success) {
      setProfileError(validation.error.issues[0]?.message ?? 'Revisa los datos de tu perfil.');
      return;
    }
    profileSavingInProgress.current = true;
    setProfileSaving(true); setProfileError('');
    try {
      let caregiverId = user.caregiverProfile.apiId;
      if (!caregiverId) {
        const caregivers = await getCuidadores(user.token);
        if (!screenMounted.current) return;
        const found = caregivers.find((item) => Number(item.usuario_id) === user.id);
        const foundId = Number(found?.id);
        if (Number.isFinite(foundId) && foundId > 0) caregiverId = foundId;
      }
      if (!caregiverId) {
        throw new Error('No se encontró tu perfil de cuidador en el servidor.');
      }

      const payload = {
        cedula: profileDraft.identificationNumber.trim(),
        titulo: profileDraft.professionalTitle.trim(),
        rfc: profileDraft.rfc.trim().toUpperCase(),
        descripcion: profileDraft.description.trim(),
        anios_experiencia: Number(profileDraft.yearsExperience || 0),
        tarifa_hora: Number(profileDraft.hourlyRate || 0),
        especialidades: profileDraft.specialties.split(',').map((s) => s.trim()).filter(Boolean).join(', '),
        verificado: user.caregiverProfile.verificado === true,
      };
      await updateCuidador(caregiverId, payload, user.token);
      if (!screenMounted.current) return;

      const name = profileDraft.name.trim();
      const phone = profileDraft.phone.trim();
      if (name !== user.name || phone !== user.phone) {
        await updateUsuario(user.id, { nombre: name, telefono: phone }, user.token);
        if (!screenMounted.current) return;
      }

      onUpdateUser((current) => current?.email === user.email && current.caregiverProfile
        ? {
          ...current,
          name,
          phone,
          caregiverProfile: {
            ...current.caregiverProfile,
            apiId: caregiverId,
            identificationNumber: payload.cedula,
            professionalTitle: payload.titulo,
            rfc: payload.rfc,
            description: payload.descripcion,
            yearsExperience: payload.anios_experiencia,
            hourlyRate: payload.tarifa_hora,
            specialties: payload.especialidades ? payload.especialidades.split(',').map((s) => s.trim()) : [],
            disponible: caregiverAvailable,
          },
        }
        : current);
      setProfileEditing(false);
    } catch (e) {
      if (screenMounted.current) setProfileError(e instanceof Error ? e.message : 'No se pudo actualizar.');
    } finally {
      profileSavingInProgress.current = false;
      if (screenMounted.current) setProfileSaving(false);
    }
  };

  const removeCaregiverProfile = async () => {
    if (profileSavingInProgress.current) return;
    if (!user.caregiverProfile?.apiId) { setProfileError('No se encontró el cuidador en API.'); return; }
    profileSavingInProgress.current = true;
    setProfileSaving(true); setProfileError('');
    try {
      await deleteCuidador(user.caregiverProfile.apiId, user.token);
      if (!screenMounted.current) return;
      onSignOut({ deactivateAvailability: false });
    } catch (e) {
      if (screenMounted.current) setProfileError(e instanceof Error ? e.message : 'No se pudo eliminar.');
    } finally {
      profileSavingInProgress.current = false;
      if (screenMounted.current) setProfileSaving(false);
    }
  };

  const deleteAccount = async () => {
    if (profileSavingInProgress.current) return;
    if (!user.id) { setProfileError('No se encontró la cuenta.'); return; }
    profileSavingInProgress.current = true;
    setProfileSaving(true); setProfileError('');
    try {
      if (user.caregiverProfile?.apiId) {
        try { await deleteCuidador(user.caregiverProfile.apiId, user.token); } catch { /* continuar con cuenta */ }
      }
      if (!screenMounted.current) return;
      await deleteUsuario(user.id, user.token);
      if (!screenMounted.current) return;
      onSignOut({ deactivateAvailability: false });
    } catch (e) {
      if (screenMounted.current) setProfileError(e instanceof Error ? e.message : 'No se pudo eliminar la cuenta.');
    } finally {
      profileSavingInProgress.current = false;
      if (screenMounted.current) setProfileSaving(false);
    }
  };

  const startEditingProfile = () => {
    setProfileDraft({
      name: user.name,
      phone: user.phone,
      identificationNumber: user.caregiverProfile?.identificationNumber ?? '',
      rfc: user.caregiverProfile?.rfc ?? '',
      professionalTitle: user.caregiverProfile?.professionalTitle ?? '',
      description: user.caregiverProfile?.description ?? '',
      yearsExperience: String(user.caregiverProfile?.yearsExperience ?? ''),
      hourlyRate: String(user.caregiverProfile?.hourlyRate ?? ''),
      specialties: (user.caregiverProfile?.specialties ?? []).join(', '),
    });
    setProfileError('');
    setProfileEditing(true);
  };

  const confirmProfileAction = async () => {
    if (!profileConfirmation) return;
    if (profileConfirmation === 'discardProfile') {
      setProfileEditing(false);
    } else if (profileConfirmation === 'removeProfile') {
      await removeCaregiverProfile();
    } else if (profileConfirmation === 'deleteAccount') {
      await deleteAccount();
    }
    if (screenMounted.current) setProfileConfirmation(null);
  };

  const loadServicios = useCallback(async () => {
    if (!user.id) return;
    setServiciosLoading(true);
    setServicioError('');
    try {
      const cuidadorId = user.caregiverProfile?.apiId;
      if (!cuidadorId) {
        if (screenMounted.current) {
          setServicios([]);
          setServicioError('No se encontró tu perfil de cuidador en el servidor.');
        }
        return;
      }
      const [data, abuelos] = await Promise.all([
        getServicios(user.token),
        getAbuelos(user.token).catch(() => [] as Record<string, unknown>[]),
      ]);
      if (!screenMounted.current) return;
      const patientNames = new Map<number, string>();
      abuelos.forEach((item) => {
        const id = Number(item.id);
        if (id) patientNames.set(id, String(item.nombre ?? `Paciente ${id}`));
      });
      const mine = data
        .map(mapServicio)
        .filter((r) => r.cuidador_id === cuidadorId)
        .map((r) => ({ ...r, abuelo_nombre: patientNames.get(r.abuelo_id) ?? r.abuelo_nombre }));
      setServicios(mine);
    } catch (e) {
      if (screenMounted.current) {
        setServicioError(e instanceof Error ? e.message : 'No se pudieron cargar servicios.');
      }
    } finally {
      if (screenMounted.current) setServiciosLoading(false);
    }
  }, [user.caregiverProfile, user.id, user.token]);

  useEffect(() => {
    if (tab !== 'clients' && tab !== 'notifications') return;
    const timeout = setTimeout(() => { void loadServicios(); }, 0);
    return () => clearTimeout(timeout);
  }, [tab, loadServicios]);

  useEffect(() => {
    if ((tab !== 'notifications' && tab !== 'messages') || !user.token) return;
    const token = user.token;
    let active = true;
    const load = async () => {
      setNotificationsLoading(true);
      setNotificationsError('');
      setNotificationsSlow(false);
      try {
        const [consultas, abuelos, servicios, persistedNotifications] = await Promise.all([
          getConsultas(token),
          getAbuelos(token).catch(() => [] as Record<string, unknown>[]),
          getServicios(token).catch(() => [] as Record<string, unknown>[]),
          getNotificaciones(token, () => {
            if (active) setNotificationsSlow(true);
          }),
        ]);
        const patientNames = new Map<number, string>();
        abuelos.forEach((item) => {
          const id = Number(item.id);
          if (id) patientNames.set(id, String(item.nombre ?? `Paciente ${id}`));
        });
        const pendingByConsulta: Record<number, number> = {};
        let pendingTotal = 0;
        await Promise.all(consultas.map(async (consulta) => {
          const consultaId = Number(consulta.consulta_id);
          if (!consultaId) return;
          try {
            const mensajes = await getMensajesConsulta(consultaId, token);
            const pending = user.id == null ? 0 : countUnanswered(mensajes, user.id);
            if (pending > 0) {
              pendingByConsulta[consultaId] = pending;
              pendingTotal += pending;
            }
          } catch {}
        }));
        const items: NotificationItem[] = [];

        if (user.caregiverProfile?.verificado) {
          items.push({
            id: 'verificacion-aprobada',
            category: 'Cuenta',
            icon: '✓',
            title: 'Cuenta autorizada',
            body: 'Tu verificación fue aprobada. Ya puedes activar tu disponibilidad.',
            time: '',
            target: 'profile',
          });
        }

        consultas.forEach((consulta) => {
          const consultaId = Number(consulta.consulta_id);
          const familiarNombre = consulta.familiar?.nombre ?? 'Una familia';
          const unread = Number(consulta.no_leidos ?? 0);
          const pending = pendingByConsulta[consultaId] ?? 0;
          items.push({
            id: `consulta-${consultaId}`,
            category: 'Mensajes',
            icon: '○',
            title: pending ? 'Mensaje sin contestar' : unread ? 'Mensaje nuevo' : 'Conversación iniciada',
            body: pending
              ? `${familiarNombre} lleva ${pending} mensaje${pending === 1 ? '' : 's'} sin contestar${unread ? ` (${unread} sin leer)` : ''}.`
              : unread
                ? `${familiarNombre} tiene ${unread} mensaje${unread === 1 ? '' : 's'} sin leer.`
                : `${familiarNombre} inició una conversación contigo.`,
            time: relativeTime(consulta.actualizado_en ?? consulta.creado_en),
            target: 'messages',
            consultaId,
            familiarId: consulta.familiar?.id,
            familiarNombre,
          });
        });

        servicios
          .filter((item) =>
            user.caregiverProfile?.apiId != null &&
            Number(item.cuidador_id) === user.caregiverProfile.apiId)
          .forEach((item) => {
            const abueloId = Number(item.abuelo_id);
            const nombre = patientNames.get(abueloId) ?? String(item.abuelos && typeof item.abuelos === 'object' && 'nombre' in item.abuelos ? String(item.abuelos.nombre) : `Paciente ${abueloId}`);
            const pendiente = !item.aceptado_por_cuidador;
            items.push({
              id: `servicio-${String(item.id)}`,
              category: 'Servicios',
              icon: '▣',
              title: pendiente ? 'Solicitud de servicio' : 'Servicio confirmado',
              body: `${nombre} · ${String(item.estado ?? 'activo')} · ${pendiente ? 'Pendiente de tu aceptación' : 'Aceptado por ti'}`,
              time: relativeTime(String(item.creado_en ?? item.inicio ?? '')),
              target: 'clients',
              abueloId,
            });
          });

        const persistedItems = persistedNotifications.map((notification): NotificationItem => ({
          id: `server-${notification.id}`,
          serverId: notification.datos?.derivada === true ? undefined : notification.id,
          readAt: notification.leida_en,
          category: notification.tipo.startsWith('mensaje') ? 'Mensajes' : 'Servicios',
          icon: notification.tipo === 'pago_recibido' ? '$' : notification.tipo === 'servicio_aceptado' ? '✓' : '▣',
          title: notification.titulo,
          body: notification.cuerpo,
          time: relativeTime(notification.creado_en),
          target: 'clients',
        }));
        const notifiedServiceIds = new Set(
          persistedNotifications
            .map((notification) => Number(notification.datos?.servicio_id))
            .filter((id) => Number.isInteger(id) && id > 0),
        );
        const localItems = items.filter((item) =>
          !item.id.startsWith('servicio-') || !notifiedServiceIds.has(Number(item.id.slice('servicio-'.length))),
        );

        if (active) {
          setRealNotifications([...persistedItems, ...localItems]);
          setUnansweredCount(pendingTotal);
          setUnansweredConsultaIds(Object.keys(pendingByConsulta).map(Number));
          setUnansweredByConsulta(pendingByConsulta);
        }
      } catch (e) {
        if (active) setNotificationsError(e instanceof Error ? e.message : 'No se pudieron cargar tus avisos.');
      } finally {
        if (active) {
          setNotificationsLoading(false);
          setNotificationsSlow(false);
        }
      }
    };
    void load();
    const interval = setInterval(() => { void load(); }, 30000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [tab, user.token, user.id, user.caregiverProfile?.verificado, user.caregiverProfile?.apiId, notificationsRefreshKey]);
  const runServiceAction = async (
    id: number,
    kind: ServiceActionKind,
    action: () => Promise<void>,
  ) => {
    if (serviceActionInProgressRef.current) return;
    serviceActionInProgressRef.current = { id, kind };
    setServiceActionInProgress({ id, kind });
    try {
      await action();
    } finally {
      serviceActionInProgressRef.current = null;
      if (screenMounted.current) setServiceActionInProgress(null);
    }
  };

  const acceptServicioRequest = (id: number) => runServiceAction(id, 'accept', async () => {
    setServicioError('');
    try {
      await aceptarServicio(id, user.token);
      if (!screenMounted.current) return;
      await loadServicios();
      if (!screenMounted.current) return;
      setNotificationsRefreshKey((key) => key + 1);
      showLocalizedAlert(language, 'Servicio aceptado', 'El chat de la cita ya está disponible para ambas partes.');
    } catch (e) {
      if (screenMounted.current) setServicioError(e instanceof Error ? e.message : 'No se pudo aceptar el servicio.');
    }
  });

  const rejectServicioRequest = (id: number) => runServiceAction(id, 'reject', async () => {
    const motivo = rejectReason.trim();
    if (!motivo) {
      setServicioError('Escribe brevemente por qué no puedes aceptar esta solicitud.');
      return;
    }
    setServicioError('');
    try {
      await rechazarServicio(id, motivo, user.token);
      if (!screenMounted.current) return;
      await loadServicios();
      if (!screenMounted.current) return;
      setRejectingServiceId(null);
      setRejectReason('');
      setNotificationsRefreshKey((key) => key + 1);
      showLocalizedAlert(language, 'Solicitud rechazada', 'El familiar recibirá una notificación con el estado de su solicitud.');
    } catch (e) {
      if (screenMounted.current) setServicioError(e instanceof Error ? e.message : 'No se pudo rechazar el servicio.');
    }
  });

  const deleteServicioRequest = (id: number) => runServiceAction(id, 'delete', async () => {
    setServicioError('');
    try {
      await deleteServicio(id, user.token);
      if (!screenMounted.current) return;
      await loadServicios();
      if (!screenMounted.current) return;
      setNotificationsRefreshKey((key) => key + 1);
    } catch (e) {
      if (screenMounted.current) setServicioError(e instanceof Error ? e.message : 'No se pudo eliminar el servicio.');
    }
  });

  const shownServicios = servicios
    .filter((item) => matchesServicioFilter(item, servicioFilter))
    .filter((item) => matchesServicioSearch(item, servicioSearch));

  return (
    <View style={styles.screen}>
      {tab === 'notifications' && (
        <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false} style={styles.contentScroll}>
          <Text style={styles.pageTitle}>Panel</Text>
          <Text style={styles.subtitle}>Resumen de tu disponibilidad, solicitudes y servicios.</Text>
          {!user.caregiverProfile?.verificado && (
            <Pressable onPress={() => onSelectTab('profile')} style={styles.verificationBanner}>
              <Text style={styles.verificationBannerTitle}>Verificación pendiente</Text>
              <Text style={styles.verificationBannerText}>
                No puedes activarte ni aparecer en el mapa hasta verificar tu cuenta. Sube tu INE y selfie en Perfil.
              </Text>
              <Text style={styles.verificationBannerAction}>Ir a verificar →</Text>
            </Pressable>
          )}
          {verificationSent && user.caregiverProfile?.verificado !== true && (
            <Text style={styles.verificationReviewText}>Documentos enviados. Tu verificación está en revisión.</Text>
          )}
          <View style={styles.summaryCard}>
            <View style={styles.summaryIcon}><Text style={styles.summaryIconText}>N</Text></View>
            <View style={styles.summaryCopy}>
              <Text style={styles.summaryTitle}>{unansweredCount ? `${unansweredCount} mensaje${unansweredCount === 1 ? '' : 's'} sin contestar` : 'Tienes novedades'}</Text>
              <Text style={styles.summarySubtitle}>{unansweredConsultaIds.length ? `${unansweredConsultaIds.length} conversación${unansweredConsultaIds.length === 1 ? '' : 'es'} esperando tu respuesta.` : 'Revisa lo que está pasando con tu perfil.'}</Text>
            </View>
            <View style={styles.countBadge}><Text style={styles.countText}>{realNotifications.length}</Text></View>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => setEarningsVisible(true)}
            style={styles.earningsEntry}
          >
            <View style={styles.earningsEntryCopy}>
              <Text style={styles.earningsEntryTitle}>Mis ganancias</Text>
              <Text style={styles.earningsEntrySubtitle}>Consulta tu saldo, pagos e historial</Text>
            </View>
            <ChevronRight color={colors.tealDark} size={20} />
          </Pressable>
          <View style={styles.dashboardAvailabilityCard}>
            <View style={styles.dashboardAvailabilityCopy}>
              <Text style={styles.dashboardAvailabilityTitle}>
                {caregiverAvailable && user.caregiverProfile?.verificado ? 'Disponible' : 'No disponible'}
              </Text>
              <Text style={styles.dashboardAvailabilityHint}>
                {user.caregiverProfile?.verificado
                  ? caregiverAvailable
                    ? 'Tu perfil aparece en cuidadores cercanos.'
                    : 'Activa tu disponibilidad para recibir solicitudes.'
                  : 'Completa tu verificación para activar el servicio.'}
              </Text>
            </View>
            <Pressable
              accessibilityRole="switch"
              accessibilityState={{
                checked: caregiverAvailable && !!user.caregiverProfile?.verificado,
                disabled: availabilitySaving || signingOut,
              }}
              disabled={availabilitySaving || signingOut}
              onPress={() => { void toggleAvailability(); }}
              style={[
                styles.switchTrack,
                caregiverAvailable && styles.switchTrackOn,
                !user.caregiverProfile?.verificado && styles.switchTrackDisabled,
                availabilitySaving && styles.switchTrackBusy,
              ]}
            >
              {availabilitySaving
                ? <ActivityIndicator color={profilePalette.primary} size="small" />
                : <View style={[styles.switchThumb, caregiverAvailable && styles.switchThumbOn]} />}
            </Pressable>
          </View>
          <View style={styles.earningsCard}>
            <View style={styles.earningsHeader}>
              <Text style={styles.earningsTitle}>Dinero acumulado</Text>
              <View style={styles.earningsBadge}>
                <Text style={styles.earningsBadgeText}>Pago semanal: Martes</Text>
              </View>
            </View>
            <Text style={styles.earningsAmount}>
              ${(resumenPagos?.acumulado_por_cobrar ?? 0).toFixed(2)} MXN
            </Text>
            <Text style={styles.earningsMeta}>
              Próximo corte y pago: martes {resumenPagos?.proximo_pago_fecha || 'próximo'} · {resumenPagos?.servicios_pendientes_pago ?? 0} servicio(s) por liquidar
            </Text>
            <Text style={styles.earningsSubmeta}>
              Total ya liquidado: ${(resumenPagos?.total_liquidado ?? 0).toFixed(2)} MXN (95% para ti, 5% comisión)
            </Text>
          </View>
          <View style={styles.dashboardSectionHeader}>
            <Text style={styles.dashboardSectionTitle}>Servicios próximos</Text>
            <Pressable accessibilityRole="button" onPress={() => onSelectTab('clients')}>
              <Text style={styles.dashboardSectionAction}>Ver solicitudes</Text>
            </Pressable>
          </View>
          {serviciosLoading ? <ActivityIndicator color={colors.tealDark} style={{ marginTop: 12 }} /> : null}
          {!serviciosLoading && shownServicios.filter((service) => service.estado === 'activo').length === 0 && (
            <Text style={styles.demoNote}>No tienes servicios activos o próximos.</Text>
          )}
          {shownServicios
            .filter((service) => service.estado === 'activo')
            .slice(0, 3)
            .map((service) => (
              <Pressable
                accessibilityRole="button"
                key={service.id}
                onPress={() => onOpenPaciente(service.abuelo_id)}
                style={styles.dashboardServiceCard}
              >
                <View style={styles.dashboardServiceCopy}>
                  <Text style={styles.dashboardServiceName}>{service.abuelo_nombre ?? `Paciente ${service.abuelo_id}`}</Text>
                  <Text style={styles.dashboardServiceMeta}>{formatServiceDate(service.inicio)} → {formatServiceDate(service.fin)}</Text>
                </View>
                <Text style={styles.dashboardServiceStatus}>
                  {service.aceptado_por_cuidador ? 'Aceptado' : 'Pendiente'}
                </Text>
              </Pressable>
            ))}
          {unansweredCount > 0 && (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setSelectedCategory('Mensajes');
                if (unansweredConsultaIds.length) onOpenConsulta(unansweredConsultaIds[0]);
              }}
              style={styles.pendingBanner}
            >
              <Text style={styles.pendingBannerTitle}>{unansweredCount} mensaje{unansweredCount === 1 ? '' : 's'} sin contestar</Text>
              <Text style={styles.pendingBannerText}>{unansweredConsultaIds.length} conversación{unansweredConsultaIds.length === 1 ? '' : 'es'} · Toca para responder</Text>
            </Pressable>
          )}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroller}>
            {categories.map((category) => (
              <Pressable
                key={category}
                onPress={() => setSelectedCategory(category)}
                style={[styles.categoryChip, selectedCategory === category && styles.selectedCategoryChip]}
              >
                <Text style={[styles.categoryText, selectedCategory === category && styles.selectedCategoryText]}>
                  {category}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          <Text style={styles.sectionEyebrow}>RECIENTES</Text>
          {notificationsLoading ? <ActivityIndicator color={colors.tealDark} style={{ marginTop: 12 }} /> : null}
          {notificationsSlow ? <Text accessibilityLiveRegion="polite" style={styles.locationError}>Conectando con el servidor, un momento...</Text> : null}
          {!!notificationsError && <Text style={styles.locationError}>{notificationsError}</Text>}
          {!notificationsLoading && realNotifications.length === 0 && (
            <Text style={styles.demoNote}>Todavía no hay avisos para mostrar.</Text>
          )}
          {realNotifications
            .filter((item) => selectedCategory === 'Todas' || item.category === selectedCategory)
            .map((item) => {
              const isRead = !!item.readAt || readNotifications.includes(item.id);
              return (
                <Pressable
                  accessibilityRole="button"
                  key={item.id}
                  onPress={() => {
                    setReadNotifications((current) => current.includes(item.id) ? current : [...current, item.id]);
                    if (item.serverId && !item.readAt && user.token) {
                      void marcarNotificacionLeida(item.serverId, user.token).catch(() => {
                        console.warn('No se pudo actualizar el estado de lectura de la notificación.');
                      });
                    }
                    if (item.consultaId) onOpenConsulta(item.consultaId);
                    else if (item.abueloId) onOpenPaciente(item.abueloId, item.familiarNombre);
                    else onSelectTab(item.target);
                  }}
                  style={[styles.notificationCard, !isRead && styles.unreadCard]}
                >
                  <View style={styles.notificationIcon}>
                    <Text style={styles.notificationIconText}>{item.icon}</Text>
                  </View>
                  <View style={styles.notificationCopy}>
                    <View style={styles.notificationTitleLine}>
                      <Text style={styles.notificationTitle}>{item.title}</Text>
                      {!isRead && <View style={styles.unreadDot} />}
                    </View>
                    <Text style={styles.notificationBody}>{item.body}</Text>
                    <Text style={styles.notificationMeta}>{item.category}{item.time ? ` · ${item.time}` : ''}</Text>
                  </View>
                </Pressable>
              );
            })}
        </ScrollView>
      )}

      {tab === 'messages' && (
        <ConsultasChat
          token={user.token}
          currentUserId={user.id}
          viewerRole="caregiver"
          onOpenClient={onOpenClient}
          unansweredCount={unansweredCount}
          unansweredConsultaIds={unansweredConsultaIds}
          unansweredByConsulta={unansweredByConsulta}
          onMessagesChanged={() => setNotificationsRefreshKey((key) => key + 1)}
          onUnreadCountChange={onUnreadCountChange}
        />
      )}

      {tab === 'clients' && (
        <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false} style={styles.contentScroll}>
          <Text style={styles.pageTitle}>Mis solicitudes</Text>
          <Text style={styles.subtitle}>Busca, acepta o rechaza las solicitudes de las familias.</Text>
          <TextInput
            onChangeText={setServicioSearch}
            placeholder="Buscar por paciente, nota, estado o ID"
            placeholderTextColor={colors.line}
            style={styles.serviceSearch}
            value={servicioSearch}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.serviceFilters}>
            {servicioFilters.map((filter) => (
              <Pressable
                key={filter.key}
                onPress={() => setServicioFilter(filter.key)}
                style={[styles.serviceFilterChip, servicioFilter === filter.key && styles.serviceFilterChipActive]}
              >
                <Text style={[styles.serviceFilterText, servicioFilter === filter.key && styles.serviceFilterTextActive]}>{filter.label}</Text>
              </Pressable>
            ))}
          </ScrollView>
          {serviciosLoading ? <ActivityIndicator color={colors.tealDark} style={{ marginTop: 12 }} /> : null}
          {servicioError ? <Text style={styles.locationError}>{servicioError}</Text> : null}
          {!serviciosLoading && servicios.length === 0 && <Text style={styles.demoNote}>No tienes solicitudes de servicio todavía.</Text>}
          {!serviciosLoading && servicios.length > 0 && shownServicios.length === 0 && <Text style={styles.demoNote}>No hay servicios con ese filtro o búsqueda.</Text>}
          {shownServicios.map((s) => (
            <View key={s.id} style={styles.detailsCard}>
              <View style={styles.serviceTopLine}>
                <Text style={styles.sectionTitle}>{s.abuelo_nombre ?? `Paciente ${s.abuelo_id}`}</Text>
                <Text style={styles.serviceStatus}>{s.estado}</Text>
              </View>
              <Text style={styles.detailText}>Servicio #{s.id} · Solicitud de {s.cuidador_nombre ?? 'una familia'}</Text>
              <Text style={styles.profileDescription}>{s.nota || 'Sin nota'}</Text>
              <Text style={styles.profileDescription}>{formatServiceDate(s.inicio)} → {formatServiceDate(s.fin)}</Text>
              <Text style={styles.profileDescription}>${s.tarifa_hora}/h · Total ${s.total} · Comisión ${s.comision}</Text>
              <Text style={styles.serviceMeta}>
                Pago: {s.estado_pago} · Familiar: {s.aceptado_por_familiar ? 'aceptó' : 'pendiente'} · Tú: {s.aceptado_por_cuidador ? 'aceptaste' : 'pendiente'}
              </Text>
              <PaymentProgressBar estado={s.estado_pago} />
              <View style={styles.serviceActions}>
                <Pressable onPress={() => onOpenPaciente(s.abuelo_id)} style={styles.messageAction}><Text style={styles.messageActionText}>Ver paciente</Text></Pressable>
                {!s.aceptado_por_cuidador && s.estado === 'activo' && (
                  <Pressable
                    accessibilityRole="button"
                    disabled={serviceActionInProgress !== null}
                    onPress={() => { void acceptServicioRequest(s.id); }}
                    style={[styles.acceptButton, serviceActionInProgress && styles.actionDisabled]}
                  >
                    {serviceActionInProgress?.id === s.id && serviceActionInProgress.kind === 'accept'
                      ? <ActivityIndicator color={colors.white} size="small" />
                      : <Text style={styles.acceptButtonText}>Aceptar</Text>}
                  </Pressable>
                )}
                {!s.aceptado_por_cuidador && s.estado === 'activo' && (
                  <Pressable
                    accessibilityRole="button"
                    disabled={serviceActionInProgress !== null}
                    onPress={() => {
                      setRejectingServiceId(s.id);
                      setRejectReason('');
                      setServicioError('');
                    }}
                    style={[styles.rejectButton, serviceActionInProgress && styles.actionDisabled]}
                  >
                    {serviceActionInProgress?.id === s.id && serviceActionInProgress.kind === 'reject'
                      ? <ActivityIndicator color={colors.ink} size="small" />
                      : <Text style={styles.rejectButtonText}>Rechazar</Text>}
                  </Pressable>
                )}
                <Pressable
                  accessibilityRole="button"
                  disabled={serviceActionInProgress !== null}
                  onPress={() => { void deleteServicioRequest(s.id); }}
                  style={[styles.deleteButton, serviceActionInProgress && styles.actionDisabled]}
                >
                  {serviceActionInProgress?.id === s.id && serviceActionInProgress.kind === 'delete'
                    ? <ActivityIndicator color={colors.accent} size="small" />
                    : <Text style={styles.deleteButtonText}>Eliminar</Text>}
                </Pressable>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      {tab === 'profile' && user.caregiverProfile && (
        <ScrollView ref={profileScrollRef} contentContainerStyle={styles.profilePage} showsVerticalScrollIndicator={false} style={styles.contentScroll}>
          <View style={styles.profileScreenHeader}>
            <Text style={styles.profileScreenTitle}>Perfil</Text>
          </View>
          <View style={styles.profileHero}>
            <View style={styles.profileIdentityRow}>
              <EditableProfileAvatar
                uri={user.profilePhotoUri}
                name={user.name}
                size={72}
                onBusyChange={setProfilePhotoSaving}
                colorOverrides={{
                  border: caregiverProfileColors.light,
                  background: caregiverProfileColors.light,
                  initial: caregiverProfileColors.primary,
                  cameraBackground: caregiverProfileColors.primary,
                  cameraForeground: caregiverProfileColors.white,
                }}
                onChange={async (uri) => {
                  onUpdateUser((current) =>
                    current && current.email === user.email && current.token === user.token
                      ? { ...current, profilePhotoUri: uri, photoUri: uri }
                      : current);
                  const apiId = user.caregiverProfile?.apiId;
                  if (apiId && user.token && !/^https?:\/\//i.test(uri)) {
                    try {
                      const res = await subirFotoCuidador(
                        apiId,
                        { uri, name: 'perfil.jpg', type: 'image/jpeg' },
                        user.token,
                      );
                      if (!screenMounted.current) return;
                      if (res?.foto_url) {
                        onUpdateUser((current) =>
                          current && current.email === user.email && current.token === user.token
                            ? { ...current, profilePhotoUri: res.foto_url, photoUri: res.foto_url }
                            : current);
                      }
                    } catch (e) {
                      if (screenMounted.current) {
                        showLocalizedAlert(
                          language,
                          'No se pudo guardar la foto en el servidor',
                          e instanceof Error ? e.message : 'Intenta de nuevo.',
                        );
                      }
                    }
                  }
                }}
              />
              <View style={styles.profileIdentityCopy}>
                <Text style={styles.profileDisplayName}>{user.name}</Text>
                <Text style={styles.profileDisplaySubtitle}>{user.caregiverProfile.professionalTitle || 'Cuidador profesional'}</Text>
                <Text numberOfLines={1} style={styles.profileContact}>{user.email}</Text>
                {!!user.phone && <Text style={styles.profileContact}>{user.phone}</Text>}
                <View style={styles.profileBadges}>
                  <View style={styles.profileRoleBadge}>
                    <Text style={styles.profileRoleBadgeText}>Cuidador</Text>
                  </View>
                  <View style={[styles.profileVerificationBadge, user.caregiverProfile.verificado && styles.profileVerificationBadgeVerified]}>
                    {user.caregiverProfile.verificado ? (
                      <ShieldCheck color={caregiverProfileColors.primary} size={14} strokeWidth={1.8} />
                    ) : (
                      <Clock3 color={caregiverProfileColors.secondary} size={14} strokeWidth={1.8} />
                    )}
                    <Text style={styles.profileVerificationBadgeText}>
                      {user.caregiverProfile.verificado ? 'Verificado' : 'Pendiente'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
            <View style={styles.profileStats}>
              <ProfileStat value={`${user.caregiverProfile.yearsExperience}`} label="Años exp." />
              <View style={styles.profileStatDivider} />
              <ProfileStat value={`$${user.caregiverProfile.hourlyRate}`} label="MXN / hora" />
              <View style={styles.profileStatDivider} />
              <ProfileStat value={`${user.caregiverProfile.specialties.length}`} label="Especialidades" />
            </View>
            <Text style={styles.profileSchedule}>
              Disponibilidad: {user.caregiverProfile.availability.days.join(', ') || 'Por definir'}
            </Text>
            <View style={styles.profileIdentityDetails}>
              <View style={styles.profileIdentityDetail}>
                <Text style={styles.profileIdentityLabel}>Cédula</Text>
                <Text style={styles.profileIdentityValue}>{user.caregiverProfile.identificationNumber || 'Sin registrar'}</Text>
              </View>
              <View style={styles.profileIdentityDetail}>
                <Text style={styles.profileIdentityLabel}>RFC</Text>
                <Text style={styles.profileIdentityValue}>{user.caregiverProfile.rfc || 'Sin registrar'}</Text>
              </View>
            </View>
            {!!user.caregiverProfile.description && (
              <Text style={styles.caregiverProfileDescription}>{user.caregiverProfile.description}</Text>
            )}
            {!!user.caregiverProfile.specialties.length && (
              <View style={styles.specialties}>
                {user.caregiverProfile.specialties.map((specialty, index) => (
                  <Text key={`${specialty}-${index}`} style={styles.specialtyChip}>{specialty}</Text>
                ))}
              </View>
            )}
            <View style={styles.profileAvailability}>
              <View style={[styles.profileAvailabilityDot, caregiverAvailable && user.caregiverProfile.verificado && styles.profileAvailabilityDotOn]} />
              <View style={styles.profileAvailabilityCopy}>
                <Text style={styles.profileAvailabilityTitle}>
                  {caregiverAvailable && user.caregiverProfile.verificado ? 'Disponible para recibir servicios' : 'No disponible'}
                </Text>
                <Text style={styles.profileAvailabilityHint}>
                  {!user.caregiverProfile.verificado
                    ? 'Completa tu verificación para activarte'
                    : caregiverAvailable && activeUntil
                      ? 'Apareces en el mapa y cercanos · se desactiva a los 30 minutos'
                      : 'Enciéndelo para aparecer en el mapa y en cercanos'}
                </Text>
              </View>
              <Pressable
                accessibilityRole="switch"
                accessibilityState={{
                  checked: caregiverAvailable && !!user.caregiverProfile.verificado,
                  disabled: availabilitySaving || signingOut,
                }}
                disabled={availabilitySaving || signingOut}
                onPress={() => { void toggleAvailability(); }}
                style={[
                  styles.switchTrack,
                  caregiverAvailable && styles.switchTrackOn,
                  !user.caregiverProfile.verificado && styles.switchTrackDisabled,
                  availabilitySaving && styles.switchTrackBusy,
                ]}
              >
                {availabilitySaving
                  ? <ActivityIndicator color={profilePalette.primary} size="small" />
                  : <View style={[styles.switchThumb, caregiverAvailable && styles.switchThumbOn]} />}
              </Pressable>
            </View>
            {profileError ? <Text style={styles.locationError}>{profileError}</Text> : null}
          </View>

          {!user.caregiverProfile.verificado && (
            <View style={[styles.detailsCard, styles.profileSectionCard]}>
            <View style={styles.profileSectionHeading}>
              <View>
                <Text style={styles.profileSectionTitle}>Verificación</Text>
                <Text style={styles.profileSectionHint}>Identidad segura para las familias</Text>
              </View>
              <View style={styles.verificationStateBadge}>
                <Text style={styles.verificationStateText}>Pendiente</Text>
              </View>
            </View>
            <Text style={styles.caregiverProfileDescription}>
              Sube una foto clara de tu INE y un selfie para que un administrador revise tu cuenta. Mientras tanto no puedes estar activo.
            </Text>
            <View style={styles.verificationRow}>
              <Pressable
                accessibilityRole="button"
                disabled={verificationImagePicking !== null || signingOut}
                onPress={() => askVerificationImage('ine')}
                style={[styles.verificationPick, verificationImagePicking !== null && styles.actionDisabled]}
              >
                {verificationImagePicking === 'ine'
                  ? <ActivityIndicator color={profilePalette.primary} size="small" />
                  : ineUri
                    ? <Image contentFit="contain" source={{ uri: ineUri }} style={styles.verificationPreview} />
                    : <Text style={styles.verificationPickText}>Seleccionar INE</Text>}
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={verificationImagePicking !== null || signingOut}
                onPress={() => askVerificationImage('selfie')}
                style={[styles.verificationPick, verificationImagePicking !== null && styles.actionDisabled]}
              >
                {verificationImagePicking === 'selfie'
                  ? <ActivityIndicator color={profilePalette.primary} size="small" />
                  : selfieUri
                    ? <Image contentFit="contain" source={{ uri: selfieUri }} style={styles.verificationPreview} />
                    : <Text style={styles.verificationPickText}>Seleccionar selfie</Text>}
              </Pressable>
            </View>
            {verificationSent && <Text style={styles.verificationReviewText}>Documentos enviados. Estamos en revisión.</Text>}
            {!!verificationError && <Text style={styles.locationError}>{verificationError}</Text>}
            <Pressable
              disabled={verificationSaving || verificationImagePicking !== null || signingOut}
              onPress={() => { void submitVerification(); }}
              style={[styles.saveLocationButton, verificationImagePicking !== null && styles.actionDisabled]}
            >
              <Text style={styles.saveLocationText}>
                {verificationSaving ? 'Enviando...' : verificationSent ? 'Volver a enviar documentos' : 'Enviar documentos'}
              </Text>
            </Pressable>
            </View>
          )}

          <View style={[styles.detailsCard, styles.profileSectionCard]}>
            <Text style={styles.profileSectionTitle}>Tu cuenta</Text>
            <Pressable accessibilityRole="button" onPress={startEditingProfile} style={styles.profileMenuRow}>
              <View style={styles.profileMenuIcon}><UserRound color={profilePalette.primary} size={20} strokeWidth={1.8} /></View>
              <View style={styles.profileMenuCopy}>
                <Text style={styles.profileMenuTitle}>Editar perfil</Text>
                <Text style={styles.profileMenuSubtitle}>{user.email} · {user.phone || 'Agrega tu teléfono'}</Text>
              </View>
              <ChevronRight color={profilePalette.neutral} size={20} strokeWidth={1.8} />
            </Pressable>
          </View>

          <Text style={styles.profileGroupTitle}>Configuración</Text>
          <View style={[styles.detailsCard, styles.profileSectionCard]}>
            <Pressable
              accessibilityRole="button"
              onPress={() => onSelectTab('notifications')}
              style={styles.profileActionRow}
            >
              <View style={styles.profileMenuIcon}><Bell color={profilePalette.primary} size={19} strokeWidth={1.8} /></View>
              <View style={styles.profileMenuCopy}>
                <Text style={styles.profileMenuTitle}>Notificaciones</Text>
                <Text style={styles.profileMenuSubtitle}>Solicitudes y novedades de tu perfil</Text>
              </View>
              <ChevronRight color={profilePalette.neutral} size={20} strokeWidth={1.8} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={openLocationSettings}
              style={[styles.profileActionRow, styles.profileActionRowLast]}
            >
              <View style={styles.profileMenuIcon}><MapPin color={profilePalette.primary} size={19} strokeWidth={1.8} /></View>
              <View style={styles.profileMenuCopy}>
                <Text style={styles.profileMenuTitle}>Direcciones y ubicaciones</Text>
                <Text numberOfLines={1} style={styles.profileMenuSubtitle}>
                  {user.caregiverProfile.serviceLocation || 'Configura tu zona de servicio'}
                </Text>
              </View>
              <ChevronRight color={profilePalette.neutral} size={20} strokeWidth={1.8} />
            </Pressable>
          </View>

          <Text style={styles.profileGroupTitle}>Preferencias</Text>
          <View style={[styles.detailsCard, styles.profileSectionCard]}>
            <Pressable accessibilityRole="button" onPress={() => onSelectTab('clients')} style={[styles.profileActionRow, styles.profileActionRowLast]}>
              <View style={styles.profileMenuIcon}><CalendarDays color={profilePalette.primary} size={19} strokeWidth={1.8} /></View>
              <View style={styles.profileMenuCopy}>
                <Text style={styles.profileMenuTitle}>Solicitudes y servicios</Text>
                <Text style={styles.profileMenuSubtitle}>Administra tus servicios con familias</Text>
              </View>
              <ChevronRight color={profilePalette.neutral} size={20} strokeWidth={1.8} />
            </Pressable>
          </View>

          <Modal visible={profileEditing} animationType="fade" transparent onRequestClose={() => setProfileConfirmation('discardProfile')}>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
              style={styles.modalKeyboardAvoiding}
            >
              <View style={styles.modalBackdrop}>
                <View style={styles.modalCard}>
                  <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
                  <Text style={styles.profileModalTitle}>Editar información</Text>
                  <Text style={styles.profileModalSubtitle}>Actualiza los datos que ven las familias en tu perfil.</Text>
                  <FormField
                    editable={!profileSaving}
                    label="Nombre completo"
                    onChangeText={(value) => setProfileDraft((draft) => ({ ...draft, name: value }))}
                    placeholder="Nombre"
                    value={profileDraft.name}
                    inputStyle={styles.locationInput}
                  />
                  <FormField
                    editable={!profileSaving}
                    keyboardType="phone-pad"
                    label="Teléfono"
                    maxLength={10}
                    onChangeText={(value) => setProfileDraft((draft) => ({ ...draft, phone: value }))}
                    placeholder="10 dígitos"
                    value={profileDraft.phone}
                    inputStyle={styles.locationInput}
                  />
                  <FormField
                    editable={!profileSaving}
                    label="Título profesional"
                    onChangeText={(value) => setProfileDraft((draft) => ({ ...draft, professionalTitle: value }))}
                    placeholder="Título profesional"
                    value={profileDraft.professionalTitle}
                    inputStyle={styles.locationInput}
                  />
                  <FormField
                    editable={!profileSaving}
                    keyboardType="number-pad"
                    label="Cédula profesional"
                    maxLength={8}
                    onChangeText={(value) => setProfileDraft((draft) => ({ ...draft, identificationNumber: value }))}
                    placeholder="Cédula"
                    value={profileDraft.identificationNumber}
                    inputStyle={styles.locationInput}
                  />
                  <FormField
                    autoCapitalize="characters"
                    editable={!profileSaving}
                    label="RFC"
                    maxLength={13}
                    onChangeText={(value) => setProfileDraft((draft) => ({ ...draft, rfc: value }))}
                    placeholder="RFC"
                    value={profileDraft.rfc}
                    inputStyle={styles.locationInput}
                  />
                  <FormField
                    editable={!profileSaving}
                    label="Descripción"
                    multiline
                    onChangeText={(value) => setProfileDraft((draft) => ({ ...draft, description: value }))}
                    placeholder="Descripción"
                    value={profileDraft.description}
                    inputStyle={[styles.locationInput, styles.profileDescriptionInput]}
                  />
                  <FormField
                    editable={!profileSaving}
                    keyboardType="number-pad"
                    label="Años de experiencia"
                    onChangeText={(value) => setProfileDraft((draft) => ({ ...draft, yearsExperience: value.replace(/\D/g, '') }))}
                    placeholder="Años de experiencia"
                    value={profileDraft.yearsExperience}
                    inputStyle={styles.locationInput}
                  />
                  <FormField
                    editable={!profileSaving}
                    keyboardType="decimal-pad"
                    label="Tarifa por hora"
                    onChangeText={(value) => setProfileDraft((draft) => ({ ...draft, hourlyRate: value.replace(/[^\d.]/g, '') }))}
                    placeholder="Tarifa por hora"
                    value={profileDraft.hourlyRate}
                    inputStyle={styles.locationInput}
                  />
                  <FormField
                    editable={!profileSaving}
                    label="Especialidades"
                    onChangeText={(value) => setProfileDraft((draft) => ({ ...draft, specialties: value }))}
                    placeholder="Especialidades, separadas por coma"
                    value={profileDraft.specialties}
                    inputStyle={styles.locationInput}
                  />
                  {profileError ? <FormNotice message={profileError} /> : null}
                  <AppButton
                    label="Guardar cambios"
                    loading={profileSaving}
                    onPress={() => void saveCaregiverProfile()}
                    style={styles.saveLocationButton}
                    labelStyle={styles.saveLocationText}
                  />
                  <AppButton
                    disabled={profileSaving}
                    label="Cancelar"
                    onPress={() => setProfileConfirmation('discardProfile')}
                    variant="secondary"
                    style={styles.signOutButton}
                    labelStyle={styles.signOutText}
                  />
                  </ScrollView>
                </View>
              </View>
            </KeyboardAvoidingView>
          </Modal>

          <View onLayout={(event) => { locationSectionOffset.current = event.nativeEvent.layout.y; }}>
            <LocationEditor
              coordinates={user.caregiverProfile.serviceCoordinates}
              location={user.caregiverProfile.serviceLocation}
              onBusyChange={setLocationActionBusy}
              onSave={onSaveLocation}
            />
          </View>

          <Text style={styles.profileGroupTitle}>Cuenta y sesión</Text>
          <View style={styles.accountActions}>
            <Pressable
              disabled={hasPendingCaregiverAction}
              onPress={() => setProfileConfirmation('removeProfile')}
              style={[styles.accountActionRow, hasPendingCaregiverAction && styles.actionDisabled]}
            >
              <View style={styles.accountActionLeading}>
                <Trash2 color={profilePalette.primary} size={18} strokeWidth={1.8} />
                <Text style={styles.accountActionTextDanger}>{profileSaving ? 'Eliminando perfil...' : 'Eliminar perfil de cuidador'}</Text>
              </View>
              <ChevronRight color={profilePalette.neutral} size={20} strokeWidth={1.8} />
            </Pressable>
            <Pressable
              disabled={hasPendingCaregiverAction}
              onPress={() => setProfileConfirmation('deleteAccount')}
              style={[styles.accountActionRow, hasPendingCaregiverAction && styles.actionDisabled]}
            >
              <View style={styles.accountActionLeading}>
                <Trash2 color={profilePalette.primary} size={18} strokeWidth={1.8} />
                <Text style={styles.accountActionTextDanger}>{profileSaving ? 'Eliminando cuenta...' : 'Eliminar cuenta'}</Text>
              </View>
              <ChevronRight color={profilePalette.neutral} size={20} strokeWidth={1.8} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={hasPendingCaregiverAction}
              onPress={confirmSignOut}
              style={[
                styles.accountActionRow,
                styles.accountSignOut,
                hasPendingCaregiverAction && styles.actionDisabled,
              ]}
            >
              <View style={styles.accountActionLeading}>
                <LogOut color={caregiverProfileColors.danger} size={18} strokeWidth={1.8} />
                <Text style={styles.accountSignOutText}>{signingOut ? 'Cerrando sesión...' : 'Cerrar sesión'}</Text>
              </View>
              {signingOut
                ? <ActivityIndicator color={caregiverProfileColors.danger} size="small" />
                : <ChevronRight color={profilePalette.neutral} size={20} strokeWidth={1.8} />}
            </Pressable>
          </View>
          <ConfirmationModal
            visible={!!profileConfirmation}
            title={profileConfirmation === 'removeProfile'
              ? '¿Eliminar perfil de cuidador?'
              : profileConfirmation === 'deleteAccount'
                ? '¿Eliminar tu cuenta?'
                : '¿Descartar cambios?'}
            message={profileConfirmation === 'removeProfile'
              ? 'Se eliminará tu perfil de cuidador y ya no aparecerá en la plataforma.'
              : profileConfirmation === 'deleteAccount'
                ? 'Esta acción eliminará tu cuenta y no se puede deshacer.'
                : 'Se cerrará el formulario y se perderán los cambios que no hayas guardado.'}
            confirmLabel={profileConfirmation === 'removeProfile' || profileConfirmation === 'deleteAccount' ? 'Sí, eliminar' : 'Descartar'}
            destructive={profileConfirmation === 'removeProfile' || profileConfirmation === 'deleteAccount'}
            loading={profileSaving && (profileConfirmation === 'removeProfile' || profileConfirmation === 'deleteAccount')}
            onCancel={() => setProfileConfirmation(null)}
            onConfirm={() => { void confirmProfileAction(); }}
          />
        </ScrollView>
      )}
      <Modal
        animationType="slide"
        onRequestClose={() => setEarningsVisible(false)}
        presentationStyle="fullScreen"
        visible={earningsVisible}
      >
        <CaregiverEarningsScreen
          active={earningsVisible}
          onBack={() => setEarningsVisible(false)}
          user={user}
        />
      </Modal>
      <Modal
        animationType="fade"
        onRequestClose={() => setRejectingServiceId(null)}
        transparent
        visible={rejectingServiceId !== null}
      >
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.rejectModalBackdrop}>
          <View accessibilityViewIsModal style={styles.rejectModalCard}>
            <Text style={styles.rejectModalTitle}>Rechazar solicitud</Text>
            <Text style={styles.rejectModalCopy}>El familiar recibirá el aviso. No incluyas información médica en este motivo.</Text>
            <TextInput
              accessibilityLabel="Motivo de rechazo"
              maxLength={500}
              multiline
              onChangeText={setRejectReason}
              placeholder="Escribe el motivo"
              placeholderTextColor={colors.muted}
              style={styles.rejectReasonInput}
              value={rejectReason}
            />
            <View style={styles.rejectModalActions}>
              <Pressable
                accessibilityRole="button"
                disabled={serviceActionInProgress !== null}
                onPress={() => setRejectingServiceId(null)}
                style={styles.rejectModalCancel}
              >
                <Text style={styles.rejectModalCancelText}>Cancelar</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={serviceActionInProgress !== null || !rejectReason.trim()}
                onPress={() => {
                  if (rejectingServiceId !== null) void rejectServicioRequest(rejectingServiceId);
                }}
                style={[styles.rejectModalConfirm, (serviceActionInProgress !== null || !rejectReason.trim()) && styles.actionDisabled]}
              >
                {serviceActionInProgress?.kind === 'reject'
                  ? <ActivityIndicator color={colors.white} size="small" />
                  : <Text style={styles.rejectModalConfirmText}>Confirmar rechazo</Text>}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function LocationEditor({
  coordinates: initialCoordinates,
  location,
  onBusyChange,
  onSave,
}: {
  coordinates?: Coordinates;
  location: string;
  onBusyChange: (busy: boolean) => void;
  onSave: (location: string, coordinates?: Coordinates) => void;
}) {
  const [value, setValue] = useState(location);
  const [error, setError] = useState('');
  const [coordinates, setCoordinates] = useState(initialCoordinates);
  const [isLocating, setIsLocating] = useState(false);
  const [expanded, setExpanded] = useState(!initialCoordinates);
  const [saving, setSaving] = useState(false);
  const operationInProgress = useRef(false);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  const requestCurrentLocation = async () => {
    if (operationInProgress.current) return;
    operationInProgress.current = true;
    setIsLocating(true);
    setError('');
    onBusyChange(true);
    try {
      const result = await getCurrentServiceLocation();
      if (!isMounted.current) return;
      if (!result.granted) {
        setError('Permite el acceso a tu ubicación para mostrarla en el mapa.');
        return;
      }
      setValue(result.label || value);
      setCoordinates(result.coordinates);
      setExpanded(false);
    } catch (locationError) {
      if (isMounted.current) {
        setError(locationError instanceof Error ? locationError.message : 'No se pudo obtener la ubicación actual.');
      }
    } finally {
      operationInProgress.current = false;
      if (isMounted.current) {
        setIsLocating(false);
        onBusyChange(false);
      }
    }
  };

  const save = async () => {
    if (operationInProgress.current) return;
    const nextLocation = value.trim();
    if (!coordinates) {
      setError('Usa tu ubicación actual para colocar el pin en el mapa.');
      return;
    }
    operationInProgress.current = true;
    setSaving(true);
    setError('');
    onBusyChange(true);
    try {
      await onSave(nextLocation || 'Ubicación actual', coordinates);
      if (isMounted.current) setExpanded(false);
    } catch (e) {
      if (isMounted.current) {
        setError(e instanceof Error ? e.message : 'No se pudo guardar la ubicación.');
      }
    } finally {
      operationInProgress.current = false;
      if (isMounted.current) {
        setSaving(false);
        onBusyChange(false);
      }
    }
  };

  return (
    <View style={styles.locationCard}>
      <Pressable
        accessibilityRole="button"
        disabled={saving || isLocating}
        onPress={() => setExpanded((v) => !v)}
        style={styles.locationHeading}
      >
        <View style={styles.locationIcon}><View style={styles.pinOuter}><View style={styles.pinInner} /></View></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionTitle}>Zona de servicio</Text>
          <Text style={styles.locationHint}>{coordinates ? (value || 'Ubicación actual seleccionada') : 'Muestra tu ubicación actual en el mapa y guárdala.'}</Text>
        </View>
        <Text style={styles.useLocationText}>{expanded ? 'Ocultar' : 'Editar'}</Text>
      </Pressable>

      {expanded ? (
        <>
          <Pressable
            accessibilityRole="button"
            disabled={isLocating || saving}
            onPress={() => { void requestCurrentLocation(); }}
            style={[styles.useLocationButton, (isLocating || saving) && styles.actionDisabled]}
          >
            <Text style={styles.useLocationText}>{isLocating ? 'Buscando ubicación...' : 'Usar mi ubicación actual'}</Text>
          </Pressable>
          {coordinates ? (
            <View style={styles.mapPreview}>
              <OpenStreetMapView
                center={coordinates}
                markers={[{ id: 'me', label: value || 'Mi ubicación', rate: 'Zona de servicio', latitude: coordinates.latitude, longitude: coordinates.longitude }]}
                showCurrentLocation
              />
            </View>
          ) : (
            <Text style={styles.coordinatesNote}>Aún no has seleccionado tu ubicación en el mapa.</Text>
          )}
          <TextInput
            accessibilityLabel="Ubicación del cuidador"
            editable={!isLocating && !saving}
            onChangeText={(text) => { setValue(text); setError(''); }}
            placeholder="Etiqueta de tu zona (opcional)"
            placeholderTextColor={colors.line}
            style={styles.locationInput}
            value={value}
          />
          {!!error && <Text accessibilityRole="alert" style={styles.locationError}>{error}</Text>}
          <Pressable
            accessibilityRole="button"
            disabled={saving || isLocating}
            onPress={() => { void save(); }}
            style={[styles.saveLocationButton, (saving || isLocating) && styles.actionDisabled]}
          >
            <Text style={styles.saveLocationText}>{saving ? 'Guardando...' : 'Guardar ubicación'}</Text>
          </Pressable>
        </>
      ) : null}
    </View>
  );
}

function ProfileStat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.profileStat}>
      <Text style={styles.profileStatValue}>{value}</Text>
      <Text style={styles.profileStatLabel}>{label}</Text>
    </View>
  );
}

const caregiverProfileColors = {
  ink: '#0F172A',
  text: '#1E293B',
  secondary: '#5B7BA6',
  primary: '#233554',
  light: '#B8CBE8',
  neutral: '#CBD5E1',
  white: '#FFFFFF',
  canvas: '#F7F9FC',
  danger: '#9F3A40',
};

const styles = createThemedStyles(() => StyleSheet.create({
  screen: { backgroundColor: colors.canvas, flex: 1 },
  contentScroll: { flex: 1 },
  page: { alignSelf: 'center', maxWidth: 780, paddingHorizontal: 19, paddingTop: 24, paddingBottom: 48, width: '100%' },
  profilePage: { backgroundColor: profilePalette.canvas, paddingHorizontal: 18, paddingTop: 18, paddingBottom: 120 },
  profileScreenHeader: { marginBottom: 14 },
  profileScreenTitle: { color: caregiverProfileColors.ink, fontSize: 24, fontWeight: '800' },
  pageTitle: { color: colors.tealDark, fontSize: 25, fontWeight: '800' },
  subtitle: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 5 },
  profileModalTitle: { color: profilePalette.ink, fontSize: 22, fontWeight: '800' },
  profileModalSubtitle: { color: profilePalette.secondary, fontSize: 12, lineHeight: 18, marginTop: 5 },
  profileHero: { backgroundColor: caregiverProfileColors.white, borderColor: caregiverProfileColors.neutral, borderRadius: 16, borderWidth: 1, marginBottom: 13, padding: 15 },
  profileIdentityRow: { alignItems: 'flex-start', flexDirection: 'row' },
  profileIdentityCopy: { flex: 1, marginLeft: 12, minWidth: 0 },
  profileDisplayName: { color: caregiverProfileColors.ink, fontSize: 17, fontWeight: '800' },
  profileDisplaySubtitle: { color: caregiverProfileColors.secondary, fontSize: 11, marginTop: 3 },
  profileContact: { color: caregiverProfileColors.text, fontSize: 10, marginTop: 4 },
  profileBadges: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  profileRoleBadge: { backgroundColor: caregiverProfileColors.primary, borderRadius: 12, paddingHorizontal: 9, paddingVertical: 5 },
  profileRoleBadgeText: { color: caregiverProfileColors.white, fontSize: 9, fontWeight: '700' },
  profileVerificationBadge: { alignItems: 'center', backgroundColor: caregiverProfileColors.light, borderRadius: 12, flexDirection: 'row', gap: 4, paddingHorizontal: 8, paddingVertical: 5 },
  profileVerificationBadgeVerified: { backgroundColor: caregiverProfileColors.light },
  profileVerificationBadgeText: { color: caregiverProfileColors.primary, fontSize: 9, fontWeight: '700' },
  profileStats: { alignItems: 'center', backgroundColor: caregiverProfileColors.light, borderRadius: 13, flexDirection: 'row', justifyContent: 'space-around', marginTop: 14, paddingVertical: 11 },
  profileStat: { alignItems: 'center', flex: 1 },
  profileStatValue: { color: caregiverProfileColors.ink, fontSize: 16, fontWeight: '800' },
  profileStatLabel: { color: caregiverProfileColors.primary, fontSize: 9, marginTop: 4, textAlign: 'center' },
  profileStatDivider: { backgroundColor: caregiverProfileColors.neutral, height: 30, width: 1 },
  profileSchedule: { color: caregiverProfileColors.primary, fontSize: 10, lineHeight: 15, marginTop: 10 },
  profileIdentityDetails: { borderColor: caregiverProfileColors.neutral, borderRadius: 12, borderWidth: 1, flexDirection: 'row', marginTop: 10, paddingHorizontal: 10, paddingVertical: 9 },
  profileIdentityDetail: { flex: 1, minWidth: 0, paddingRight: 7 },
  profileIdentityLabel: { color: caregiverProfileColors.secondary, fontSize: 9, fontWeight: '700' },
  profileIdentityValue: { color: caregiverProfileColors.text, fontSize: 10, marginTop: 3 },
  caregiverProfileDescription: { color: caregiverProfileColors.primary, fontSize: 10, lineHeight: 15, marginTop: 10 },
  profileAvailability: { alignItems: 'center', backgroundColor: caregiverProfileColors.canvas, borderRadius: 12, flexDirection: 'row', marginTop: 12, paddingHorizontal: 11, paddingVertical: 10 },
  profileAvailabilityDot: { backgroundColor: caregiverProfileColors.neutral, borderRadius: 5, height: 10, width: 10 },
  profileAvailabilityDotOn: { backgroundColor: caregiverProfileColors.primary },
  profileAvailabilityCopy: { flex: 1, marginLeft: 9 },
  profileAvailabilityTitle: { color: caregiverProfileColors.ink, fontSize: 11, fontWeight: '800' },
  profileAvailabilityHint: { color: caregiverProfileColors.secondary, fontSize: 9, lineHeight: 13, marginTop: 3 },
  summaryCard: { alignItems: 'center', backgroundColor: colors.tealPale, borderRadius: 16, flexDirection: 'row', marginTop: 19, padding: 14 },
  earningsEntry: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 16, borderWidth: 1, flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, minHeight: 64, paddingHorizontal: 15, paddingVertical: 11 },
  earningsEntryCopy: { flex: 1 },
  earningsEntryTitle: { color: colors.tealDark, fontSize: 13, fontWeight: '800' },
  earningsEntrySubtitle: { color: colors.muted, fontSize: 11, marginTop: 4 },
  summaryIcon: { alignItems: 'center', backgroundColor: colors.surface, borderRadius: 22, height: 44, justifyContent: 'center', width: 44 },
  summaryIconText: { color: colors.tealDark, fontSize: 23 },
  summaryCopy: { flex: 1, marginLeft: 11 },
  summaryTitle: { color: colors.tealDark, fontSize: 12, fontWeight: '800' },
  summarySubtitle: { color: colors.muted, fontSize: 10, marginTop: 4 },
  countBadge: { alignItems: 'center', backgroundColor: colors.teal, borderRadius: 13, height: 26, justifyContent: 'center', width: 26 },
  countText: { color: colors.white, fontSize: 11, fontWeight: '800' },
  pendingBanner: { backgroundColor: colors.highlightSoft, borderRadius: 14, marginTop: 10, padding: 12 },
  pendingBannerTitle: { color: colors.tealDark, fontSize: 11, fontWeight: '800' },
  pendingBannerText: { color: colors.ink, fontSize: 9, marginTop: 4 },
  categoryScroller: { flexGrow: 0, marginBottom: 22, marginTop: 17 },
  categoryChip: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 17, borderWidth: 1, marginRight: 7, paddingHorizontal: 12, paddingVertical: 8 },
  selectedCategoryChip: { backgroundColor: colors.teal, borderColor: colors.tealDark },
  categoryText: { color: colors.muted, fontSize: 10, fontWeight: '600' },
  selectedCategoryText: { color: colors.white },
  sectionEyebrow: { color: colors.muted, fontSize: 9, fontWeight: '800', letterSpacing: 1, marginBottom: 9 },
  notificationCard: { alignItems: 'flex-start', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 20, borderWidth: 1, flexDirection: 'row', marginBottom: 9, padding: 14 },
  unreadCard: { borderColor: colors.tealPale },
  notificationIcon: { alignItems: 'center', backgroundColor: colors.tealPale, borderRadius: 21, height: 42, justifyContent: 'center', width: 42 },
  notificationIconText: { color: colors.tealDark, fontSize: 18, fontWeight: '800' },
  reviewIcon: { backgroundColor: colors.highlightSoft },
  reviewIconText: { color: colors.ink },
  notificationCopy: { flex: 1, marginLeft: 10 },
  notificationTitleLine: { alignItems: 'center', flexDirection: 'row' },
  notificationTitle: { color: colors.tealDark, flex: 1, fontSize: 11, fontWeight: '800' },
  unreadDot: { backgroundColor: colors.teal, borderRadius: 4, height: 7, marginLeft: 5, width: 7 },
  notificationBody: { color: colors.muted, fontSize: 10, lineHeight: 15, marginTop: 5 },
  notificationMeta: { color: colors.tealDark, fontSize: 9, fontWeight: '600', marginTop: 7 },
  rejectModalBackdrop: { alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.42)', flex: 1, justifyContent: 'center', padding: 20 },
  rejectModalCard: { backgroundColor: colors.surface, borderRadius: 22, maxWidth: 460, padding: 22, width: '100%' },
  rejectModalTitle: { color: colors.ink, fontSize: 18, fontWeight: '800' },
  rejectModalCopy: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 8 },
  rejectReasonInput: { backgroundColor: colors.canvas, borderColor: colors.line, borderRadius: 13, borderWidth: 1, color: colors.ink, minHeight: 100, padding: 12, textAlignVertical: 'top', marginTop: 16 },
  rejectModalActions: { flexDirection: 'row', gap: 10, marginTop: 18 },
  rejectModalCancel: { alignItems: 'center', borderRadius: 12, flex: 1, justifyContent: 'center', minHeight: 48 },
  rejectModalCancelText: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  rejectModalConfirm: { alignItems: 'center', backgroundColor: colors.teal, borderRadius: 12, flex: 1, justifyContent: 'center', minHeight: 48, paddingHorizontal: 10 },
  rejectModalConfirmText: { color: colors.white, fontSize: 12, fontWeight: '800', textAlign: 'center' },
  demoNote: { color: colors.muted, fontSize: 9, lineHeight: 14, marginTop: 13, textAlign: 'center' },
  conversationCard: { alignItems: 'center', backgroundColor: colors.surface, borderBottomColor: colors.line, borderBottomWidth: 1, flexDirection: 'row', paddingHorizontal: 8, paddingVertical: 14 },
  conversationCopy: { flex: 1, marginLeft: 11 },
  conversationTitleLine: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  conversationName: { color: colors.ink, fontSize: 12, fontWeight: '800' },
  conversationTime: { color: colors.muted, fontSize: 9 },
  conversationPreview: { color: colors.muted, fontSize: 10, marginTop: 5 },
  conversationPlace: { color: colors.tealDark, fontSize: 9, marginTop: 4 },
  chatScreen: { backgroundColor: colors.canvas, flex: 1 },
  chatHeader: { alignItems: 'center', backgroundColor: colors.surface, borderBottomColor: colors.line, borderBottomWidth: 1, flexDirection: 'row', paddingHorizontal: 14, paddingVertical: 10 },
  chatBack: { alignItems: 'center', height: 38, justifyContent: 'center', marginRight: 7, width: 29 },
  chatBackText: { color: colors.ink, fontSize: 30, lineHeight: 34, marginTop: -4 },
  chatHeaderCopy: { flex: 1, marginLeft: 9 },
  chatName: { color: colors.ink, fontSize: 12, fontWeight: '800' },
  chatStatus: { color: colors.muted, fontSize: 9, marginTop: 3 },
  chatContent: { alignItems: 'flex-start', flexGrow: 1, paddingHorizontal: 16, paddingVertical: 18 },
  chatDate: { alignSelf: 'center', color: colors.muted, fontSize: 9, fontWeight: '700', marginBottom: 18 },
  messageBubble: { backgroundColor: colors.surface, borderRadius: 15, borderBottomLeftRadius: 4, marginBottom: 10, maxWidth: '82%', paddingHorizontal: 12, paddingVertical: 10 },
  ownMessage: { alignSelf: 'flex-end', backgroundColor: colors.teal, borderBottomLeftRadius: 15, borderBottomRightRadius: 4 },
  messageText: { color: colors.ink, fontSize: 11, lineHeight: 16 },
  ownMessageText: { color: colors.white },
  composer: { alignItems: 'center', backgroundColor: colors.surface, borderTopColor: colors.line, borderTopWidth: 1, flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 9 },
  composerInput: { backgroundColor: colors.canvas, borderRadius: 20, color: colors.ink, flex: 1, fontSize: 11, height: 40, paddingHorizontal: 14 },
  sendButton: { alignItems: 'center', backgroundColor: colors.teal, borderRadius: 20, height: 38, justifyContent: 'center', marginLeft: 8, width: 38 },
  sendButtonText: { color: colors.white, fontSize: 19, fontWeight: '700' },
  contactSummary: { alignItems: 'center', alignSelf: 'flex-start', backgroundColor: colors.tealPale, borderRadius: 13, flexDirection: 'row', marginVertical: 18, paddingHorizontal: 13, paddingVertical: 9 },
  contactSummaryNumber: { color: colors.tealDark, fontSize: 15, fontWeight: '800' },
  contactSummaryText: { color: colors.tealDark, fontSize: 10, marginLeft: 7 },
  clientCard: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 15, borderWidth: 1, flexDirection: 'row', marginBottom: 10, padding: 12 },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.tealDark, fontWeight: '800' },
  clientCopy: { flex: 1, marginLeft: 10 },
  clientName: { color: colors.ink, fontSize: 11, fontWeight: '800' },
  clientRelationship: { color: colors.muted, fontSize: 9, marginTop: 4 },
  clientLocation: { color: colors.tealDark, fontSize: 9, marginTop: 5 },
  messageAction: { backgroundColor: colors.tealPale, borderRadius: 15, marginLeft: 7, paddingHorizontal: 10, paddingVertical: 8 },
  messageActionText: { color: colors.muted, fontSize: 9, fontWeight: '800' },
  locationCard: { backgroundColor: profilePalette.surface, borderColor: profilePalette.neutral, borderRadius: 16, borderWidth: 1, marginTop: 13, padding: 15 },
  locationHeading: { alignItems: 'center', flexDirection: 'row', marginBottom: 12 },
  locationIcon: { alignItems: 'center', backgroundColor: profilePalette.light, borderRadius: 18, height: 36, justifyContent: 'center', marginRight: 9, width: 36 },
  pinOuter: { alignItems: 'center', backgroundColor: profilePalette.primary, borderRadius: 8, height: 16, justifyContent: 'center', width: 16 },
  pinInner: { backgroundColor: profilePalette.surface, borderRadius: 3, height: 6, width: 6 },
  sectionTitle: { color: profilePalette.ink, fontSize: 13, fontWeight: '700' },
  locationHint: { color: profilePalette.secondary, fontSize: 10, marginTop: 3 },
  locationInput: { backgroundColor: profilePalette.surface, borderColor: profilePalette.neutral, borderRadius: 10, borderWidth: 1, color: profilePalette.ink, fontSize: 12, minHeight: 43, paddingHorizontal: 11, paddingVertical: 10 },
  profileDescriptionInput: { minHeight: 96, textAlignVertical: 'top' },
  useLocationButton: { alignSelf: 'flex-start', backgroundColor: profilePalette.light, borderRadius: 10, marginTop: 8, paddingHorizontal: 10, paddingVertical: 8 },
  useLocationText: { color: profilePalette.primary, fontSize: 10, fontWeight: '700' },
  mapPreview: { borderRadius: 12, height: 190, marginTop: 10, overflow: 'hidden' },
  coordinatesNote: { color: profilePalette.secondary, fontSize: 10, marginTop: 7 },
  locationError: { color: profilePalette.primary, fontSize: 10, marginTop: 6 },
  saveLocationButton: { alignItems: 'center', backgroundColor: profilePalette.primary, borderRadius: 10, marginTop: 9, minHeight: 44, justifyContent: 'center', paddingHorizontal: 10, paddingVertical: 10 },
  saveLocationText: { color: profilePalette.white, fontSize: 11, fontWeight: '800' },
  detailsCard: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 16, borderWidth: 1, marginTop: 12, padding: 14 },
  serviceSearch: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 11, borderWidth: 1, color: colors.ink, fontSize: 11, marginTop: 14, paddingHorizontal: 11, paddingVertical: 9 },
  serviceFilters: { flexGrow: 0, marginBottom: 10, marginTop: 10 },
  serviceFilterChip: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 16, borderWidth: 1, marginRight: 7, paddingHorizontal: 11, paddingVertical: 7 },
  serviceFilterChipActive: { backgroundColor: colors.teal, borderColor: colors.tealDark },
  serviceFilterText: { color: colors.muted, fontSize: 10, fontWeight: '700' },
  serviceFilterTextActive: { color: colors.white },
  serviceTopLine: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  serviceStatus: { backgroundColor: colors.highlightSoft, borderRadius: 9, color: colors.ink, fontSize: 9, fontWeight: '800', overflow: 'hidden', paddingHorizontal: 7, paddingVertical: 3 },
  serviceMeta: { color: colors.tealDark, fontSize: 9, lineHeight: 13, marginTop: 7 },
  serviceActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 9 },
  acceptButton: { backgroundColor: colors.teal, borderRadius: 15, paddingHorizontal: 10, paddingVertical: 8 },
  acceptButtonText: { color: colors.white, fontSize: 9, fontWeight: '800' },
  rejectButton: { backgroundColor: colors.highlightSoft, borderRadius: 15, paddingHorizontal: 10, paddingVertical: 8 },
  rejectButtonText: { color: colors.ink, fontSize: 9, fontWeight: '800' },
  deleteButton: { backgroundColor: colors.tealPale, borderRadius: 15, paddingHorizontal: 10, paddingVertical: 8 },
  deleteButtonText: { color: colors.accent, fontSize: 9, fontWeight: '800' },
  profileSectionCard: { borderColor: profilePalette.neutral, borderRadius: 16, marginTop: 13, padding: 15 },
  profileSectionHeading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  profileSectionTitle: { color: profilePalette.ink, fontSize: 13, fontWeight: '700' },
  profileSectionHint: { color: profilePalette.secondary, fontSize: 10, marginTop: 3 },
  profileGroupTitle: { color: profilePalette.secondary, fontSize: 12, fontWeight: '700', marginBottom: 8, marginTop: 18 },
  verificationStateBadge: { backgroundColor: profilePalette.light, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6 },
  verificationStateText: { color: profilePalette.primary, fontSize: 9, fontWeight: '800' },
  profileMenuRow: { alignItems: 'center', flexDirection: 'row', marginTop: 9, minHeight: 52, paddingVertical: 5 },
  profileActionRow: { alignItems: 'center', borderBottomColor: profilePalette.neutral, borderBottomWidth: 1, flexDirection: 'row', minHeight: 56, paddingVertical: 7 },
  profileActionRowLast: { borderBottomWidth: 0 },
  profileMenuIcon: { alignItems: 'center', backgroundColor: profilePalette.light, borderRadius: 19, height: 38, justifyContent: 'center', width: 38 },
  profileMenuCopy: { flex: 1, marginLeft: 11, minWidth: 0 },
  profileMenuTitle: { color: profilePalette.ink, fontSize: 13, fontWeight: '700' },
  profileMenuSubtitle: { color: profilePalette.secondary, fontSize: 10, marginTop: 4 },
  accountActions: { backgroundColor: profilePalette.surface, borderColor: profilePalette.neutral, borderRadius: 16, borderWidth: 1, marginTop: 13, paddingHorizontal: 13 },
  accountActionRow: { alignItems: 'center', borderBottomColor: profilePalette.neutral, borderBottomWidth: 1, flexDirection: 'row', justifyContent: 'space-between', minHeight: 52 },
  accountActionLeading: { alignItems: 'center', flex: 1, flexDirection: 'row', gap: 11, minWidth: 0 },
  accountSignOut: { backgroundColor: profilePalette.light, borderBottomWidth: 0, borderRadius: 12, marginBottom: 9, marginTop: 8, minHeight: 48, paddingHorizontal: 10 },
  accountActionText: { color: profilePalette.ink, fontSize: 13, fontWeight: '700' },
  accountActionTextDanger: { color: profilePalette.primary, flexShrink: 1, fontSize: 12, fontWeight: '700' },
  accountSignOutText: { color: caregiverProfileColors.danger, fontSize: 13, fontWeight: '700' },
  actionDisabled: { opacity: 0.55 },
  profileDescription: { color: colors.muted, fontSize: 10, lineHeight: 15, marginTop: 7 },
  detailText: { color: colors.tealDark, fontSize: 10, fontWeight: '700', marginTop: 7 },
  specialties: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  specialtyChip: { backgroundColor: caregiverProfileColors.light, borderRadius: 11, color: caregiverProfileColors.primary, fontSize: 9, marginBottom: 5, marginRight: 5, overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 6 },
  signOutButton: { alignItems: 'center', borderColor: profilePalette.neutral, borderRadius: 12, borderWidth: 1, marginTop: 14, paddingVertical: 12 },
  signOutText: { color: profilePalette.primary, fontSize: 12, fontWeight: '700' },
  modalBackdrop: { alignItems: 'center', backgroundColor: profilePalette.ink, flex: 1, justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 24 },
  modalKeyboardAvoiding: { flex: 1 },
  modalCard: { backgroundColor: profilePalette.surface, borderRadius: 16, maxHeight: '90%', maxWidth: 520, width: '100%' },
  modalContent: { padding: 20, paddingBottom: 28 },
  switchTrack: { width: 48, height: 28, borderRadius: 14, backgroundColor: profilePalette.neutral, padding: 2 },
  switchTrackOn: { backgroundColor: profilePalette.primary },
  switchTrackDisabled: { opacity: 0.45 },
  switchTrackBusy: { alignItems: 'center', justifyContent: 'center' },
  switchThumb: { width: 24, height: 24, borderRadius: 12, backgroundColor: profilePalette.surface },
  switchThumbOn: { marginLeft: 20 },
  dashboardAvailabilityCard: { alignItems: 'center', backgroundColor: profilePalette.surface, borderColor: profilePalette.neutral, borderRadius: 16, borderWidth: 1, flexDirection: 'row', marginTop: 12, padding: 14 },
  dashboardAvailabilityCopy: { flex: 1, paddingRight: 12 },
  dashboardAvailabilityTitle: { color: profilePalette.ink, fontSize: 13, fontWeight: '800' },
  dashboardAvailabilityHint: { color: profilePalette.secondary, fontSize: 10, lineHeight: 15, marginTop: 4 },
  earningsCard: { backgroundColor: profilePalette.surface, borderColor: profilePalette.neutral, borderRadius: 16, borderWidth: 1, marginTop: 12, padding: 14 },
  earningsHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  earningsTitle: { color: profilePalette.ink, fontSize: 13, fontWeight: '800' },
  earningsBadge: { backgroundColor: profilePalette.light, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 },
  earningsBadgeText: { color: profilePalette.primary, fontSize: 9, fontWeight: '800' },
  earningsAmount: { color: profilePalette.primary, fontSize: 22, fontWeight: '900', marginTop: 6 },
  earningsMeta: { color: profilePalette.ink, fontSize: 10, lineHeight: 15, marginTop: 4 },
  earningsSubmeta: { color: profilePalette.secondary, fontSize: 9, lineHeight: 14, marginTop: 2 },
  dashboardSectionHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8, marginTop: 20 },
  dashboardSectionTitle: { color: profilePalette.ink, fontSize: 14, fontWeight: '800' },
  dashboardSectionAction: { color: profilePalette.primary, fontSize: 10, fontWeight: '800' },
  dashboardServiceCard: { alignItems: 'center', backgroundColor: profilePalette.surface, borderColor: profilePalette.neutral, borderRadius: 14, borderWidth: 1, flexDirection: 'row', marginBottom: 8, padding: 12 },
  dashboardServiceCopy: { flex: 1, paddingRight: 8 },
  dashboardServiceName: { color: profilePalette.ink, fontSize: 12, fontWeight: '800' },
  dashboardServiceMeta: { color: profilePalette.secondary, fontSize: 9, lineHeight: 14, marginTop: 4 },
  dashboardServiceStatus: { backgroundColor: profilePalette.light, borderRadius: 10, color: profilePalette.primary, fontSize: 9, fontWeight: '800', overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 6 },
  verificationBanner: { backgroundColor: colors.highlightSoft, borderColor: colors.gold, borderRadius: 14, borderWidth: 1, marginTop: 14, padding: 13 },
  verificationBannerTitle: { color: colors.tealDark, fontSize: 12, fontWeight: '800' },
  verificationBannerText: { color: colors.muted, fontSize: 10, lineHeight: 15, marginTop: 5 },
  verificationBannerAction: { color: colors.muted, fontSize: 10, fontWeight: '800', marginTop: 8 },
  verificationReviewText: { color: profilePalette.primary, fontSize: 10, fontWeight: '700', marginTop: 9 },
  verificationRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  verificationPick: { alignItems: 'center', backgroundColor: profilePalette.canvas, borderColor: profilePalette.neutral, borderRadius: 12, borderWidth: 1, flex: 1, height: 96, justifyContent: 'center', overflow: 'hidden' },
  verificationPickText: { color: profilePalette.primary, fontSize: 10, fontWeight: '700', textAlign: 'center' },
  verificationPreview: { height: 96, width: '100%' },
}));
