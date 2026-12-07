import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Platform, Text, View } from 'react-native';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppSettingsProvider, useAppSettings } from './src/context/AppSettingsContext';
import { showLocalizedAlert } from './src/utils/localizedAlert';
import { AuthScreen } from './src/screens/AuthScreen';
import { WelcomeScreen } from './src/screens/WelcomeScreen';
import { ClientProfileScreen } from './src/screens/ClientProfileScreen';
import { CaregiverProfileScreen } from './src/screens/CaregiverProfileScreen';
import { ExploreScreen } from './src/screens/ExploreScreen';
import { SimpleTabScreen } from './src/screens/SimpleTabScreen';
import { CaregiverOnboardingScreen } from './src/screens/CaregiverOnboardingScreen';
import { ServiceRequestScreen } from './src/screens/ServiceRequestScreen';
import { CaregiverWorkspaceScreen } from './src/screens/CaregiverWorkspaceScreen';
import { BottomTabBar, CaregiverTabKey, FamilyTabKey, TabKey } from './src/components/BottomTabBar';
import { createCuidador, createUbicacionTiempoReal, getAbuelos, getConsultas, getCuidadores, getServicios, iniciarConsulta, subirFotoCuidador, updateCuidadorDisponible, updateCuidadorUbicacion, updateUsuario } from './src/api/auth';
import { setPagosUnauthorizedHandler } from './src/api/pagos';
import { eliminarTokenPush, registrarTokenPush } from './src/api/notificaciones';
import { registerForPushNotifications } from './src/utils/pushNotifications';
import { Caregiver, Servicio, UserAccount } from './src/types';
import { mapServicio } from './src/utils/servicio';
import { colors } from './src/theme';
import { AppScreen } from './src/components/AppScreen';
import { OfflineBanner } from './src/components/OfflineBanner';
import { TermsAndConditionsScreen } from './src/screens/TermsAndConditionsScreen';
import { TERMS_VERSION } from './src/legal/termsContent';
import { useTermsConsent } from './src/hooks/useTermsConsent';
import type { ReactNode } from 'react';

type AuthMode = 'login' | 'signup';
type SignOutOptions = { deactivateAvailability?: boolean };

const ACTIVE_WINDOW_MS = 30 * 60 * 1000;

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

if (Platform.OS !== 'web') {
  void SplashScreen.preventAutoHideAsync();
}

type SelectedPatient = {
  abueloId: number;
  familiarNombre?: string;
  consultaId?: number;
};

function getCaregiverTab(tab: TabKey): CaregiverTabKey {
  return tab === 'messages' || tab === 'clients' || tab === 'profile' || tab === 'notifications'
    ? tab
    : 'notifications';
}

function getFamilyTab(tab: TabKey): FamilyTabKey {
  return tab === 'care' || tab === 'messages' || tab === 'account' ? tab : 'account';
}

function AppContent() {
  const { ready, resolvedThemeMode, language, notifications } = useAppSettings();
  const { acceptConsent, getConsentForUser } = useTermsConsent();
  const [pendingLegalUser, setPendingLegalUser] = useState<UserAccount | null>(null);
  const [legalLoading, setLegalLoading] = useState(false);
  const [legalError, setLegalError] = useState('');
  const [activeTab, setActiveTab] = useState<TabKey>('explore');
  const [selectedCaregiver, setSelectedCaregiver] = useState<Caregiver | null>(null);
  const [selectedPatient, setSelectedPatient] = useState<SelectedPatient | null>(null);
  const [serviceRequestCaregiver, setServiceRequestCaregiver] = useState<Caregiver | null>(null);
  const [editingServicio, setEditingServicio] = useState<Servicio | null>(null);
  const [servicioRefreshKey, setServicioRefreshKey] = useState(0);
  const [activeConsultaId, setActiveConsultaId] = useState<number | null>(null);
  const [chatLoading, setChatLoading] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [signedInUser, setSignedInUser] = useState<UserAccount | null>(null);
  const pushTokenRef = useRef<string | null>(null);
  const [unreadMessageCount, setUnreadMessageCount] = useState(0);
  const [caregiverSetup, setCaregiverSetup] = useState<UserAccount | null>(null);
  const [availabilityActivatedAt, setAvailabilityActivatedAt] = useState<number | null>(null);
  const [signOutInProgress, setSignOutInProgress] = useState(false);
  const handleUnreadCountChange = useCallback((count: number) => {
    setUnreadMessageCount(Math.max(0, count));
  }, []);

  useEffect(() => {
    const user = signedInUser;
    if (!user?.token || Platform.OS === 'web') return undefined;
    let active = true;
    const handleNotificationResponse = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      Notifications.clearLastNotificationResponse();
      if (user.role === 'caregiver') {
        setActiveTab('notifications');
        return;
      }

      setActiveTab('care');
      const serviceId = Number(response.notification.request.content.data?.servicio_id);
      if (!Number.isInteger(serviceId) || serviceId < 1) return;
      void getServicios(user.token).then((rows) => {
        const service = rows.map(mapServicio).find((item) => item.id === serviceId);
        if (active && service) setEditingServicio(service);
      }).catch((error) => {
        if (active) console.warn('No se pudo abrir el servicio desde la notificación.', error);
      });
    };
    handleNotificationResponse(Notifications.getLastNotificationResponse());
    const responseSubscription = Notifications.addNotificationResponseReceivedListener(handleNotificationResponse);

    void registerForPushNotifications()
      .then((pushToken) => {
        if (active && pushToken && user.token) {
          pushTokenRef.current = pushToken;
          const platform = Platform.OS === 'ios' ? 'ios' : 'android';
          return registrarTokenPush(pushToken, platform, user.token, notifications);
        }
        return undefined;
      })
      .catch(() => {
        if (active) console.warn('No se pudo registrar este dispositivo para notificaciones push.');
      });

    return () => {
      active = false;
      responseSubscription.remove();
    };
  }, [notifications, signedInUser?.token, signedInUser?.role]);

  useEffect(() => {
    const token = signedInUser?.token;
    if (!token) {
      return;
    }

    let active = true;
    let requestInProgress = false;
    const refreshUnreadCount = async () => {
      if (requestInProgress || AppState.currentState === 'background') return;
      requestInProgress = true;
      try {
        const consultations = await getConsultas(token);
        if (active) handleUnreadCountChange(
          consultations.reduce((total, consultation) =>
            total + Math.max(0, Number(consultation.no_leidos ?? 0)), 0),
        );
      } catch (error) {
        if (active) console.warn('No se pudo actualizar el contador de mensajes sin leer.', error);
      } finally {
        requestInProgress = false;
      }
    };

    void refreshUnreadCount();
    const interval = setInterval(() => { void refreshUnreadCount(); }, 20000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshUnreadCount();
    });
    return () => {
      active = false;
      clearInterval(interval);
      subscription.remove();
    };
  }, [handleUnreadCountChange, signedInUser?.token]);

  useEffect(() => {
    setPagosUnauthorizedHandler(() => {
      setSignedInUser(null);
      setCaregiverSetup(null);
      setAvailabilityActivatedAt(null);
      setAuthMode('login');
      setHasStarted(true);
      setActiveTab('explore');
      setSelectedCaregiver(null);
      setSelectedPatient(null);
      setServiceRequestCaregiver(null);
      setEditingServicio(null);
      setActiveConsultaId(null);
      setUnreadMessageCount(0);
    });
    return () => setPagosUnauthorizedHandler(undefined);
  }, []);

  const reporterApiId = signedInUser?.caregiverProfile?.apiId;
  const reporterToken = signedInUser?.token;
  const reporterAvailable = signedInUser?.role === 'caregiver'
    && signedInUser.caregiverProfile?.verificado === true
    && !!signedInUser.caregiverProfile?.disponible;
  const needsVerification = signedInUser?.role === 'caregiver'
    && !!signedInUser.caregiverProfile
    && signedInUser.caregiverProfile.verificado !== true;

  const renderAppScreen = (children: ReactNode) => (
    <AppScreen
      navigationBarStyle={resolvedThemeMode === 'dark' ? 'dark' : 'light'}
      statusBarStyle={resolvedThemeMode === 'dark' ? 'light' : 'dark'}
    >
      <View style={{ flex: 1 }}>{children}</View>
      <OfflineBanner />
    </AppScreen>
  );

  useEffect(() => {
    if (!needsVerification || !reporterApiId || !reporterToken) return;
    let active = true;
    const refreshVerification = async () => {
      try {
        const cuidadores = await getCuidadores(reporterToken);
        const found = cuidadores.find((c) => Number(c.id) === reporterApiId);
        if (active && found && Boolean(found.verificado)) {
          setSignedInUser((current) => current?.caregiverProfile
            ? { ...current, caregiverProfile: { ...current.caregiverProfile, verificado: true } }
            : current);
        }
      } catch {}
    };
    void refreshVerification();
    const interval = setInterval(() => { void refreshVerification(); }, 30000);
    return () => { active = false; clearInterval(interval); };
  }, [needsVerification, reporterApiId, reporterToken]);

  useEffect(() => {
    if (!reporterAvailable || !reporterApiId || !reporterToken) return;
    let active = true;
    const reportLocation = async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (!permission.granted) return;
        const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        if (!active) return;
        const coords = {
          latitud: position.coords.latitude,
          longitud: position.coords.longitude,
          precision_metros: 10,
        };
        try {
          await updateCuidadorUbicacion(reporterApiId, coords, reporterToken);
        } catch (e) {
          const message = e instanceof Error ? e.message : '';
          if (!/servicio activo/i.test(message)) return;
          const servicios = await getServicios(reporterToken);
          const activeService = servicios.find(
            (item) => Number(item.cuidador_id) === reporterApiId && String(item.estado) === 'activo',
          );
          const abueloId = activeService ? Number(activeService.abuelo_id) : NaN;
          if (!Number.isFinite(abueloId)) return;
          await createUbicacionTiempoReal(
            { ...coords, cuidador_id: reporterApiId, abuelo_id: abueloId },
            reporterToken,
          );
        }
      } catch {}
    };
    void reportLocation();
    const interval = setInterval(() => { void reportLocation(); }, 60000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void reportLocation();
    });
    return () => {
      active = false;
      clearInterval(interval);
      subscription.remove();
    };
  }, [reporterAvailable, reporterApiId, reporterToken]);

  useEffect(() => {
    if (!reporterAvailable || !availabilityActivatedAt || !reporterApiId || !reporterToken) return;
    const deactivate = async () => {
      try { await updateCuidadorDisponible(reporterApiId, false, reporterToken); } catch {}
      setSignedInUser((current) => current?.caregiverProfile
        ? { ...current, caregiverProfile: { ...current.caregiverProfile, disponible: false } }
        : current);
      setAvailabilityActivatedAt(null);
      showLocalizedAlert(language, 'Disponibilidad finalizada', 'Pasaron 30 minutos y tu perfil se desactivó automáticamente.');
    };
    const remaining = ACTIVE_WINDOW_MS - (Date.now() - availabilityActivatedAt);
    if (remaining <= 0) {
      void deactivate();
      return;
    }
    const timeout = setTimeout(() => { void deactivate(); }, remaining);
    return () => clearTimeout(timeout);
  }, [reporterAvailable, availabilityActivatedAt, reporterApiId, reporterToken, language]);

  const continueAfterConsent = (user: UserAccount) => {
    setHasStarted(true);
    setAuthMode(null);
    if (user.role === 'caregiver') {
      if (user.caregiverProfile) {
        setSignedInUser(user);
        setAvailabilityActivatedAt(user.caregiverProfile.disponible ? Date.now() : null);
        setActiveTab('notifications');
      } else {
        setCaregiverSetup(user);
      }
      return;
    }
    setSignedInUser(user);
    setActiveTab('account');
  };

  if (!ready || legalLoading) {
    return renderAppScreen(
      <View style={{ alignItems: 'center', flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator color={colors.teal} />
      </View>,
    );
  }

  if (pendingLegalUser) {
    return renderAppScreen(
      <TermsAndConditionsScreen
        mode="onboarding"
        onAccepted={async () => {
          if (!pendingLegalUser.id) throw new Error('No se encontró el identificador de tu cuenta para registrar la aceptación.');
          await acceptConsent(pendingLegalUser.id);
          setLegalError('');
          setPendingLegalUser(null);
          continueAfterConsent(pendingLegalUser);
        }}
        storageError={legalError}
      />,
    );
  }

  if (signOutInProgress) {
    return renderAppScreen(
      <View style={{ alignItems: 'center', flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator color={colors.teal} />
        <Text style={{ color: colors.ink, fontSize: 14, marginTop: 12 }}>Cerrando sesión...</Text>
      </View>,
    );
  }

  const openAuth = (mode: AuthMode) => {
    setHasStarted(true);
    setAuthMode(mode);
  };

  const handleAuthComplete = async (user: UserAccount) => {
    setHasStarted(true);
    setAuthMode(null);
    if (!user.id) {
      showLocalizedAlert(language, 'No se pudo verificar la cuenta', 'Vuelve a iniciar sesión. Necesitamos el identificador de tu cuenta para asociar el consentimiento.');
      setAuthMode('login');
      return;
    }

    setLegalLoading(true);
    setLegalError('');
    try {
      const consent = await getConsentForUser(user.id);
      if (consent?.version === TERMS_VERSION) {
        continueAfterConsent(user);
      } else {
        setPendingLegalUser(user);
      }
    } catch (error) {
      setPendingLegalUser(user);
      setLegalError(error instanceof Error ? error.message : 'No se pudo consultar la aceptación anterior.');
    } finally {
      setLegalLoading(false);
    }
  };

  const handleSignOut = async ({ deactivateAvailability = true }: SignOutOptions = {}) => {
    if (signOutInProgress) return;
    const userToSignOut = signedInUser;
    setSignOutInProgress(true);
    setSignedInUser(null);
    setUnreadMessageCount(0);
    const pushToken = pushTokenRef.current;
    pushTokenRef.current = null;
    if (pushToken && userToSignOut?.token) {
      void eliminarTokenPush(pushToken, userToSignOut.token).catch((error) => {
        console.warn('No se pudo desvincular el token push al cerrar sesión.', error);
      });
    }
    let availabilityError: unknown;
    try {
      const caregiver = userToSignOut?.role === 'caregiver' ? userToSignOut.caregiverProfile : undefined;
      if (deactivateAvailability && caregiver?.disponible && caregiver.apiId) {
        await updateCuidadorDisponible(caregiver.apiId, false, userToSignOut?.token);
      }
    } catch (error) {
      availabilityError = error;
    } finally {
      setSignedInUser(null);
      setCaregiverSetup(null);
      setAvailabilityActivatedAt(null);
      setAuthMode('login');
      setHasStarted(true);
      setActiveTab('explore');
      setSelectedCaregiver(null);
      setSelectedPatient(null);
      setServiceRequestCaregiver(null);
      setEditingServicio(null);
      setServicioRefreshKey(0);
      setActiveConsultaId(null);
      setChatLoading(false);
      setSignOutInProgress(false);
    }

    if (availabilityError) {
      showLocalizedAlert(
        language,
        'Sesión cerrada',
        `No se pudo desactivar tu disponibilidad en el servidor. ${availabilityError instanceof Error ? availabilityError.message : 'Comprueba tu estado más tarde.'}`,
      );
    }
  };

  const handleRequestCare = () => {
    if (!signedInUser) {
      openAuth('login');
      return;
    }
    if (signedInUser.role !== 'family') {
      showLocalizedAlert(language, 'Solo familiares', 'Los cuidadores no pueden solicitar sus propios servicios.');
      return;
    }
    if (!selectedCaregiver) return;
    setServiceRequestCaregiver(selectedCaregiver);
  };

  const handleContactCaregiver = async () => {
    if (!selectedCaregiver) return;
    if (!signedInUser) {
      openAuth('login');
      return;
    }
    if (signedInUser.role !== 'family') {
      showLocalizedAlert(language, 'Solo familiares', 'Los cuidadores pueden ver el historial, pero no iniciar conversaciones.');
      return;
    }

    const cuidadorId = Number(selectedCaregiver.id);
    if (!Number.isFinite(cuidadorId)) {
      showLocalizedAlert(language, 'No se pudo iniciar el chat', 'Este cuidador no tiene un identificador válido.');
      return;
    }

    setChatLoading(true);
    try {
      const consulta = await iniciarConsulta(cuidadorId, signedInUser.token);
      setActiveConsultaId(Number(consulta.consulta_id));
      setSelectedCaregiver(null);
      setActiveTab('messages');
    } catch (e) {
      showLocalizedAlert(language, 'No se pudo iniciar el chat', e instanceof Error ? e.message : 'Intenta de nuevo.');
    } finally {
      setChatLoading(false);
    }
  };

  const openPatientProfile = (abueloId: number, familiarNombre?: string, consultaId?: number) => {
    setSelectedPatient({ abueloId, familiarNombre, consultaId });
  };

  const handleOpenClientProfile = async (familiarId: number, familiarNombre: string, consultaId: number) => {
    if (!signedInUser?.token) return;
    try {
      const abuelos = await getAbuelos(signedInUser.token);
      const found = abuelos.find((item) => Number(item.familiar_id) === familiarId);
      if (!found || !found.id) {
        showLocalizedAlert(language, 'Sin paciente registrado', 'Esta familia todavía no tiene un paciente en su perfil.');
        return;
      }
      openPatientProfile(Number(found.id), familiarNombre, consultaId);
    } catch (e) {
      showLocalizedAlert(language, 'No se pudo abrir el perfil', e instanceof Error ? e.message : 'Intenta de nuevo.');
    }
  };

  const handleOpenConsulta = (consultaId: number) => {
    setActiveConsultaId(consultaId);
    setSelectedPatient(null);
    setActiveTab('messages');
  };

  const finishCaregiverProfile = async (user: UserAccount) => {
    try {
      if (user.id && user.caregiverProfile) {
        const existing = user.caregiverProfile;
        let apiId = existing.apiId;
        let verificado = existing.verificado ?? false;
        if (!apiId) {
          try {
            const cuidadores = await getCuidadores(user.token);
            const found = cuidadores.find((c) => Number(c.usuario_id) === user.id);
            if (found?.id) {
              apiId = Number(found.id);
              verificado = Boolean(found.verificado);
            }
          } catch {
            // si falla la consulta, intentamos crear
          }
        }
        if (!apiId) {
          const res = await createCuidador(
            {
              usuario_id: user.id,
              cedula: existing.identificationNumber.trim(),
              titulo: existing.professionalTitle.trim(),
              rfc: existing.rfc.trim().toUpperCase(),
              descripcion: existing.description.trim(),
              anios_experiencia: Number(existing.yearsExperience),
              tarifa_hora: Number(existing.hourlyRate),
              especialidades: existing.specialties.join(', '),
            },
            user.token,
          );
          apiId = res && typeof res === 'object' && 'id' in res ? Number((res as { id?: unknown }).id) : undefined;
          if (res && typeof res === 'object' && 'verificado' in res) {
            verificado = Boolean((res as { verificado?: unknown }).verificado);
          }
        }
        try {
          await updateUsuario(user.id, { rol: 'cuidador' }, user.token);
        } catch {
          // si el backend no permite cambiar rol, el perfil de cuidador ya fue creado
        }
        let disponibleActivo = verificado && (existing.disponible ?? false);
        if (apiId && verificado) {
          try {
            await updateCuidadorDisponible(apiId, true, user.token);
            disponibleActivo = true;
          } catch {}
        }
        if (apiId && existing.serviceCoordinates) {
          try {
            await updateCuidadorUbicacion(
              apiId,
              {
                latitud: existing.serviceCoordinates.latitude,
                longitud: existing.serviceCoordinates.longitude,
                precision_metros: 10,
              },
              user.token,
            );
          } catch {}
        }
        let uploadedPhotoUrl = user.profilePhotoUri ?? user.photoUri;
        if (apiId && uploadedPhotoUrl && !/^https?:\/\//i.test(uploadedPhotoUrl)) {
          try {
            const fotoRes = await subirFotoCuidador(
              apiId,
              { uri: uploadedPhotoUrl, name: 'perfil.jpg', type: 'image/jpeg' },
              user.token,
            );
            if (fotoRes?.foto_url) uploadedPhotoUrl = fotoRes.foto_url;
          } catch {
            // conservar URI local si falla la subida inicial
          }
        }
        user = {
          ...user,
          role: 'caregiver',
          photoUri: uploadedPhotoUrl,
          profilePhotoUri: uploadedPhotoUrl,
          caregiverProfile: { ...existing, apiId, disponible: disponibleActivo, verificado },
        };
      }
      setSignedInUser(user);
      setAvailabilityActivatedAt(user.caregiverProfile?.disponible ? Date.now() : null);
      setCaregiverSetup(null);
      setActiveTab('notifications');
    } catch (e) {
      showLocalizedAlert(language, 'No se pudo crear el perfil de cuidador', e instanceof Error ? e.message : 'Intenta de nuevo.');
      throw e;
    }
  };

  if (caregiverSetup) {
    return renderAppScreen(
      <CaregiverOnboardingScreen
        account={caregiverSetup}
        onCancel={() => {
          setCaregiverSetup(null);
          setActiveTab('account');
        }}
        onComplete={finishCaregiverProfile}
      />,
    );
  }

  if (authMode) {
    return (
      <AuthScreen
        mode={authMode}
        onBack={() => setAuthMode(null)}
        onChangeMode={setAuthMode}
        onComplete={handleAuthComplete}
      />
    );
  }

  if (!hasStarted) {
    return <WelcomeScreen onBegin={() => setAuthMode('login')} />;
  }

  if (selectedPatient) {
    return renderAppScreen(
      <ClientProfileScreen
        abueloId={selectedPatient.abueloId}
        familiarNombre={selectedPatient.familiarNombre}
        consultaId={selectedPatient.consultaId}
        token={signedInUser?.token}
        onBack={() => setSelectedPatient(null)}
        onOpenChat={() => {
          if (selectedPatient.consultaId) handleOpenConsulta(selectedPatient.consultaId);
          else setSelectedPatient(null);
        }}
      />,
    );
  }

  if (editingServicio) {
    return renderAppScreen(
      <ServiceRequestScreen
        servicio={editingServicio}
        token={signedInUser?.token ?? ''}
        readOnly
        onBack={() => setEditingServicio(null)}
        onPaymentUpdated={() => setServicioRefreshKey((key) => key + 1)}
        onCreated={() => {
          setEditingServicio(null);
          setServicioRefreshKey((key) => key + 1);
          setActiveTab('care');
          showLocalizedAlert(language, 'Servicio actualizado', 'Los cambios ya están disponibles en Mis cuidados.');
        }}
      />,
    );
  }

  if (serviceRequestCaregiver) {
    return renderAppScreen(
      <ServiceRequestScreen
        caregiver={serviceRequestCaregiver}
        token={signedInUser?.token ?? ''}
        onBack={() => setServiceRequestCaregiver(null)}
        onRegisterAbuelo={() => {
          setServiceRequestCaregiver(null);
          setSelectedCaregiver(null);
          setActiveTab('account');
        }}
        onCreated={() => {
          setServiceRequestCaregiver(null);
          setSelectedCaregiver(null);
          setServicioRefreshKey((key) => key + 1);
          setActiveTab('care');
          showLocalizedAlert(language, 'Solicitud enviada', 'El cuidador verá el servicio en su apartado de Servicios.');
        }}
      />,
    );
  }

  if (selectedCaregiver) {
    return renderAppScreen(
      <CaregiverProfileScreen
        caregiver={selectedCaregiver}
        onBack={() => setSelectedCaregiver(null)}
        onRequestCare={handleRequestCare}
        onMessage={handleContactCaregiver}
        messageLoading={chatLoading}
      />,
    );
  }

  return (
    <AppScreen
      navigationBarStyle={resolvedThemeMode === 'dark' ? 'dark' : 'light'}
      statusBarStyle={resolvedThemeMode === 'dark' ? 'light' : 'dark'}
    >
      <View style={{ flex: 1 }}>
        {signedInUser?.role === 'caregiver' ? (
          <CaregiverWorkspaceScreen
            tab={getCaregiverTab(activeTab)}
            user={signedInUser}
            onSelectTab={setActiveTab}
            onOpenConsulta={handleOpenConsulta}
            onOpenPaciente={openPatientProfile}
            onOpenClient={handleOpenClientProfile}
            activeUntil={availabilityActivatedAt ? availabilityActivatedAt + ACTIVE_WINDOW_MS : null}
            onUnreadCountChange={handleUnreadCountChange}
            onAvailabilityChange={(disponible) => setAvailabilityActivatedAt(disponible ? Date.now() : null)}
            onSaveLocation={async (serviceLocation, serviceCoordinates) => {
              const apiId = signedInUser.caregiverProfile?.apiId;
              if (apiId && serviceCoordinates) {
                await updateCuidadorUbicacion(apiId, {
                  latitud: serviceCoordinates.latitude,
                  longitud: serviceCoordinates.longitude,
                  precision_metros: 10,
                }, signedInUser.token);
              }
              setSignedInUser((current) => {
                if (current?.role !== 'caregiver' || !current.caregiverProfile) return current;
                return {
                  ...current,
                  caregiverProfile: { ...current.caregiverProfile, serviceLocation, serviceCoordinates },
                };
              });
            }}
            onUpdateUser={setSignedInUser}
            onSignOut={handleSignOut}
          />
        ) : activeTab === 'explore' ? (
          <ExploreScreen onSelectCaregiver={setSelectedCaregiver} token={signedInUser?.token} />
        ) : (
          <SimpleTabScreen
            tab={getFamilyTab(activeTab)}
            signedInUser={signedInUser}
            onSelectTab={setActiveTab}
            onSelectCaregiver={setSelectedCaregiver}
            onEditServicio={setEditingServicio}
            servicioRefreshKey={servicioRefreshKey}
            activeConsultaId={activeConsultaId}
            onActiveConsultaChange={setActiveConsultaId}
            onUnreadCountChange={handleUnreadCountChange}
            onOpenAuth={openAuth}
            onSignOut={handleSignOut}
            onUpdateUser={setSignedInUser}
            onSaveCareRecipient={(recipient) => {
              setSignedInUser((current) => {
                if (!current || current.role !== 'family') return current;
                const careRecipients = current.careRecipients ?? [];
                const exists = careRecipients.some((item) => item.id === recipient.id);
                return {
                  ...current,
                  careRecipients: exists
                    ? careRecipients.map((item) => (item.id === recipient.id ? recipient : item))
                    : [...careRecipients, recipient],
                };
              });
            }}
            onDeleteCareRecipient={(recipientId) => {
              setSignedInUser((current) => {
                if (!current || current.role !== 'family') return current;
                return {
                  ...current,
                  careRecipients: (current.careRecipients ?? []).filter((item) => item.id !== recipientId),
                };
              });
            }}
          />
        )}
        <BottomTabBar
          role={signedInUser?.role}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          unreadCount={unreadMessageCount}
        />
      </View>
    </AppScreen>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  useEffect(() => {
    if ((fontsLoaded || fontError) && Platform.OS !== 'web') {
      void SplashScreen.hideAsync();
    }
  }, [fontError, fontsLoaded]);

  if (fontError) throw fontError;
  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <AppSettingsProvider>
        <AppContent />
      </AppSettingsProvider>
    </SafeAreaProvider>
  );
}
