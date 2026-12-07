import { useMemo, useState, type ReactNode } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  View,
 StyleSheet} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Bell,
  CalendarDays,
  ChevronRight,
  CreditCard,
  Globe,
  HelpCircle,
  Info,
  LogOut,
  MapPin,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  Trash2,
  UserRound,
} from 'lucide-react-native';
import { updateUsuario } from '../api/auth';
import { crearSetupIntent, eliminarMetodoPago, listarMetodosPago, MetodoPagoTarjeta } from '../api/auth';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { EmergencyDirectoryModal } from '../components/EmergencyDirectoryModal';
import { ProfileSupportSection } from '../components/ProfileSupportSection';
import { EditableProfileAvatar } from '../components/EditableProfileAvatar';
import { ProfileImage } from '../components/ProfileImage';
import { LocalizedText as Text } from '../components/LocalizedText';
import { AppButton } from '../components/AppButton';
import { FormField } from '../components/FormField';
import { TermsAndConditionsScreen } from './TermsAndConditionsScreen';
import { useAppSettings, type AppLanguage } from '../context/AppSettingsContext';
import { useTermsConsent } from '../hooks/useTermsConsent';
import { translateText } from '../i18n';
import { colors, createThemedStyles } from '../theme';
import type { TabKey } from '../components/BottomTabBar';
import type { UserAccount } from '../types';

type SettingsPage = 'profile' | 'dependents' | 'security' | 'notifications' | 'language' | 'locations' | 'appointments' | 'about' | 'help';
type ProfileConfirmation = 'signOut' | 'deleteAccount' | null;

type Props = {
  visible: boolean;
  user: UserAccount;
  onClose: () => void;
  onSignOut: () => void;
  onDeleteAccount?: () => Promise<void> | void;
  onOpenTab: (tab: TabKey) => void;
  onEditProfile?: () => void;
  onProfilePhotoChange?: (uri: string) => void;
  onOpenDependents?: () => void;
  dependentsContent?: ReactNode;
  onOpenLocations?: () => void;
  onOpenAppointments?: () => void;
  embedded?: boolean;
};

const languageNames: Record<AppLanguage, string> = { es: 'Español', en: 'English' };

export function ProfileScreen({
  visible,
  user,
  onClose,
  onSignOut,
  onDeleteAccount,
  onOpenTab,
  onEditProfile,
  onProfilePhotoChange,
  onOpenDependents,
  dependentsContent,
  onOpenLocations,
  onOpenAppointments,
  embedded = false,
}: Props) {
  const { themeMode, resolvedThemeMode, language, notifications, updateSettings, setLanguage, persistenceError } = useAppSettings();
  const [page, setPage] = useState<SettingsPage | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [paymentsModalVisible, setPaymentsModalVisible] = useState(false);
  const [savedCards, setSavedCards] = useState<MetodoPagoTarjeta[]>([]);
  const [cardsLoading, setCardsLoading] = useState(false);
  const [cardsError, setCardsError] = useState('');
  const [addingCard, setAddingCard] = useState(false);

  const loadSavedCards = async () => {
    if (!user.token) return;
    setCardsLoading(true);
    setCardsError('');
    try {
      const list = await listarMetodosPago(user.token);
      setSavedCards(Array.isArray(list) ? list : []);
    } catch (e) {
      setCardsError(e instanceof Error ? e.message : 'No se pudieron cargar tus tarjetas.');
    } finally {
      setCardsLoading(false);
    }
  };

  const handleOpenPayments = () => {
    setPaymentsModalVisible(true);
    void loadSavedCards();
  };

  const handleAddCard = async () => {
    if (!user.token || addingCard) return;
    setAddingCard(true);
    setCardsError('');
    try {
      const res = await crearSetupIntent(user.token);
      showLocalizedAlert(
        language,
        'SetupIntent creado',
        `Listo para vincular tarjeta en Stripe (cliente: ${res.customer_id}).`,
      );
      await loadSavedCards();
    } catch (e) {
      setCardsError(e instanceof Error ? e.message : 'No se pudo iniciar el registro de tarjeta.');
    } finally {
      setAddingCard(false);
    }
  };

  const handleDeleteCard = async (pmId: string) => {
    if (!user.token) return;
    try {
      await eliminarMetodoPago(pmId, user.token);
      setSavedCards((prev) => prev.filter((c) => c.id !== pmId));
    } catch (e) {
      setCardsError(e instanceof Error ? e.message : 'No se pudo eliminar la tarjeta.');
    }
  };
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [confirmation, setConfirmation] = useState<ProfileConfirmation>(null);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [emergencyDirectoryOpen, setEmergencyDirectoryOpen] = useState(false);
  const [legalSection, setLegalSection] = useState<'terms' | 'privacy' | null>(null);
  const { consent, error: consentError, ready: consentReady } = useTermsConsent(user.id);

  const recipients = useMemo(() => user.careRecipients ?? [], [user.careRecipients]);
  const recipientNames = recipients.slice(0, 2).map((recipient) => recipient.name).filter(Boolean);
  const recipientSummary = recipientNames.length
    ? `${recipientNames.join(' & ')}${recipients.length > 2 ? ` +${recipients.length - 2}` : ''}`
    : '';
  const roleLabel = user.role === 'caregiver' ? 'Cuidador' : 'Familiar';
  const AppearanceIcon = resolvedThemeMode === 'dark' ? Sun : Moon;

  const closeSettings = () => {
    setPage(null);
    setLegalSection(null);
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError('');
    onClose();
  };

  const closeAnd = (callback?: () => void) => {
    closeSettings();
    callback?.();
  };

  const openTab = (tab: TabKey, callback?: () => void) => {
    closeSettings();
    if (callback) callback();
    else onOpenTab(tab);
  };

  const savePassword = async () => {
    setPasswordError('');
    if (!user.id) {
      setPasswordError('No se encontró el identificador de tu cuenta.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Las contraseñas no coinciden.');
      return;
    }
    setPasswordSaving(true);
    try {
      await updateUsuario(user.id, { password: newPassword }, user.token);
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert(
        translateText('Contraseña actualizada', language),
        translateText('Tu contraseña se guardó correctamente.', language),
      );
      setPage(null);
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : 'No se pudo actualizar la contraseña.');
    } finally {
      setPasswordSaving(false);
    }
  };

  const confirmSignOut = () => setConfirmation('signOut');
  const confirmDeleteAccount = () => setConfirmation('deleteAccount');

  const confirmAccountAction = async () => {
    if (confirmation === 'signOut') {
      setConfirmation(null);
      onSignOut();
      return;
    }
    if (confirmation !== 'deleteAccount' || !onDeleteAccount) return;

    setDeletingAccount(true);
    try {
      await onDeleteAccount();
      setConfirmation(null);
    } catch (error) {
      Alert.alert(
        translateText('No se pudo eliminar la cuenta', language),
        error instanceof Error ? error.message : translateText('Intenta de nuevo.', language),
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  const updatePreference = async (patch: Parameters<typeof updateSettings>[0]) => {
    try {
      await updateSettings(patch);
    } catch (error) {
      Alert.alert(
        translateText('No se pudo guardar', language),
        error instanceof Error ? error.message : translateText('Intenta de nuevo.', language),
      );
    }
  };

  const renderMain = () => (
    <>
      <View style={styles.userCard}>
        {onProfilePhotoChange ? (
          <EditableProfileAvatar
            name={user.name}
            onChange={onProfilePhotoChange}
            size={62}
            uri={user.profilePhotoUri}
          />
        ) : user.profilePhotoUri ? (
          <ProfileImage
            fallbackText={user.name}
            label={translateText('Foto de perfil', language)}
            uri={user.profilePhotoUri}
            style={styles.avatar}
          />
        ) : (
          <View style={[styles.avatar, styles.avatarFallback]}>
            <Text style={styles.avatarInitial}>{user.name.trim().charAt(0).toUpperCase() || 'U'}</Text>
          </View>
        )}
        <View style={styles.userCopy}>
          <Text numberOfLines={2} style={styles.userName}>{user.name}</Text>
          <Text numberOfLines={1} style={styles.userEmail}>{user.email}</Text>
          {!!user.phone && <Text numberOfLines={1} style={styles.userEmail}>{user.phone}</Text>}
          <View style={styles.roleBadge}><Text style={styles.roleBadgeText}>{roleLabel}</Text></View>
        </View>
      </View>

      {user.role === 'family' && (
        <>
          <Pressable
            accessibilityRole="button"
            disabled={!dependentsContent && !onOpenDependents}
            onPress={() => (dependentsContent ? setPage('dependents') : closeAnd(onOpenDependents))}
            style={({ pressed }) => [styles.dependentsCard, pressed && styles.pressed]}
          >
            <View style={styles.dependentAvatars}>
              {(recipients.length ? recipients.slice(0, 2) : [null]).map((recipient, index) => (
                <View
                  key={recipient?.id ?? 'recipient-placeholder'}
                  style={[styles.dependentAvatar, index > 0 && styles.dependentAvatarOverlap]}
                >
                  <Text style={styles.dependentAvatarText}>{recipient?.name?.trim().charAt(0).toUpperCase() || '+'}</Text>
                </View>
              ))}
            </View>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>Mis Personas Mayores</Text>
              <Text numberOfLines={1} style={styles.rowSubtitle}>
                {recipientSummary || 'Agrega personas mayores'}
              </Text>
            </View>
            <ChevronRight color={colors.line} size={20} strokeWidth={1.8} />
          </Pressable>
        </>
      )}

      <Text style={styles.sectionTitle}>{user.role === 'caregiver' ? 'Perfil profesional' : 'Cuenta'}</Text>
      <View style={styles.groupCard}>
        {onEditProfile && (
          <SettingsRow
            icon={<UserRound color={colors.ink} size={19} strokeWidth={1.8} />}
            title={user.role === 'caregiver' ? 'Editar perfil y tarifas' : 'Editar perfil'}
            onPress={() => (onEditProfile ? closeAnd(onEditProfile) : setPage('profile'))}
          />
        )}
        {user.role === 'caregiver' && (
          <SettingsRow
            icon={<CalendarDays color={colors.ink} size={19} strokeWidth={1.8} />}
            title="Especialidades y disponibilidad"
            onPress={() => (onEditProfile ? closeAnd(onEditProfile) : setPage('profile'))}
          />
        )}
        <SettingsRow
          icon={<ShieldCheck color={colors.ink} size={19} strokeWidth={1.8} />}
          title="Seguridad y privacidad"
          onPress={() => setPage('security')}
          last
        />
      </View>

      <Text style={styles.sectionTitle}>Configuración</Text>
      <View style={styles.groupCard}>
        <View style={styles.appearanceHeader}>
          <View style={styles.leadingIcon}><AppearanceIcon color={colors.ink} size={19} strokeWidth={1.8} /></View>
          <View style={styles.rowCopy}>
            <Text style={styles.rowTitle}>Apariencia</Text>
            <Text style={styles.rowSubtitle}>
              {themeMode === 'system'
                ? 'Seguir el dispositivo'
                : themeMode === 'dark' ? 'Modo oscuro' : 'Modo claro'}
            </Text>
          </View>
        </View>
        <View accessibilityRole="radiogroup" style={styles.themeOptions}>
          {([
            ['system', 'Sistema'],
            ['light', 'Claro'],
            ['dark', 'Oscuro'],
          ] as const).map(([mode, label]) => {
            const selected = themeMode === mode;
            return (
              <Pressable
                accessibilityLabel={translateText(label, language)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected, selected }}
                key={mode}
                onPress={() => void updatePreference({ themeMode: mode })}
                style={[styles.themeOption, selected && styles.themeOptionSelected]}
              >
                <Text style={[styles.themeOptionText, selected && styles.themeOptionTextSelected]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
        <SettingsRow
          icon={<Bell color={colors.ink} size={19} strokeWidth={1.8} />}
          title="Notificaciones"
          subtitle="Preferencias locales"
          onPress={() => setPage('notifications')}
        />
        <SettingsRow
          icon={<Globe color={colors.ink} size={19} strokeWidth={1.8} />}
          title="Idioma"
          subtitle={languageNames[language]}
          onPress={() => setPage('language')}
          last={user.role !== 'caregiver'}
        />
        {user.role === 'caregiver' && (
          <SettingsRow
            icon={<MapPin color={colors.ink} size={19} strokeWidth={1.8} />}
            title="Zona de cobertura"
            subtitle="Ubicación y área de servicio"
            onPress={() => (onOpenLocations ? openTab('profile', onOpenLocations) : setPage('locations'))}
            last
          />
        )}
      </View>

      <Text style={styles.sectionTitle}>{user.role === 'caregiver' ? 'Servicios' : 'Preferencias'}</Text>
      <View style={styles.groupCard}>
        {user.role === 'caregiver' ? (
          <SettingsRow
            icon={<CalendarDays color={colors.ink} size={19} strokeWidth={1.8} />}
            title="Solicitudes y agenda"
            onPress={() => openTab('clients')}
          />
        ) : (
          <>
            <SettingsRow
              icon={<MapPin color={colors.ink} size={19} strokeWidth={1.8} />}
              title="Direcciones y ubicaciones"
              onPress={() => setPage('locations')}
            />
            <SettingsRow
              icon={<CalendarDays color={colors.ink} size={19} strokeWidth={1.8} />}
              title="Mis citas y horarios"
              onPress={() => setPage('appointments')}
            />
            <SettingsRow
              icon={<CreditCard color={colors.ink} size={19} strokeWidth={1.8} />}
              title="Métodos de pago"
              onPress={handleOpenPayments}
            />
          </>
        )}
        <SettingsRow
          icon={<Info color={colors.ink} size={19} strokeWidth={1.8} />}
          title="Sobre nosotros"
          onPress={() => setPage('about')}
          last
        />
      </View>

      <ProfileSupportSection
        onOpenTerms={() => setLegalSection('terms')}
        onOpenPrivacy={() => setLegalSection('privacy')}
        onOpenEmergency={() => setEmergencyDirectoryOpen(true)}
        onOpenHelp={() => setPage('help')}
      />
      <View style={styles.groupCard}>
        {onDeleteAccount && (
          <SettingsRow
            icon={<Trash2 color={colors.teal} size={19} strokeWidth={1.8} />}
            title="Eliminar cuenta"
            onPress={confirmDeleteAccount}
          />
        )}
        <SettingsRow
          icon={<LogOut color={colors.teal} size={19} strokeWidth={1.8} />}
          title="Cerrar sesión"
          onPress={confirmSignOut}
          last
        />
      </View>
    </>
  );

  const renderPage = () => {
    if (!page) return null;

    if (page === 'profile') {
      return (
        <View style={styles.pageCard}>
          <View style={styles.editProfileHeader}>
            {onProfilePhotoChange && (
              <EditableProfileAvatar
                name={user.name}
                onChange={onProfilePhotoChange}
                size={76}
                uri={user.profilePhotoUri}
              />
            )}
            <View style={styles.editProfileIdentity}>
              <Text style={styles.panelTitle}>{user.name}</Text>
              <Text style={styles.panelDescription}>{roleLabel}</Text>
            </View>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.rowSubtitle}>Correo</Text>
            <Text style={styles.rowTitle}>{user.email}</Text>
          </View>
          {!!user.phone && (
            <View style={styles.infoRow}>
              <Text style={styles.rowSubtitle}>Teléfono</Text>
              <Text style={styles.rowTitle}>{user.phone}</Text>
            </View>
          )}
        </View>
      );
    }

    if (page === 'dependents') {
      return <View style={styles.dependentsPage}>{dependentsContent}</View>;
    }

    if (page === 'security') {
      return (
        <View style={styles.pageCard}>
          <View style={styles.panelIcon}><ShieldCheck color={colors.teal} size={22} strokeWidth={1.8} /></View>
          <Text style={styles.panelTitle}>Seguridad y privacidad</Text>
          <Text style={styles.panelDescription}>Actualiza la contraseña de tu cuenta. Usa al menos 8 caracteres.</Text>
          <FormField
            autoCapitalize="none"
            autoComplete="new-password"
            label="Nueva contraseña"
            onChangeText={setNewPassword}
            placeholder="Nueva contraseña"
            secureTextEntry
            value={newPassword}
            inputStyle={styles.input}
          />
          <FormField
            autoCapitalize="none"
            autoComplete="new-password"
            label="Confirmar contraseña"
            onChangeText={setConfirmPassword}
            placeholder="Confirmar contraseña"
            secureTextEntry
            value={confirmPassword}
            inputStyle={styles.input}
          />
          {!!passwordError && <Text accessibilityRole="alert" style={styles.errorText}>{passwordError}</Text>}
          <AppButton
            label="Guardar contraseña"
            loading={passwordSaving}
            onPress={() => void savePassword()}
            style={styles.primaryButton}
            labelStyle={styles.primaryButtonText}
          />
        </View>
      );
    }

    if (page === 'notifications') {
      return (
        <View style={styles.pageCard}>
          <View style={styles.panelIcon}><Bell color={colors.teal} size={22} strokeWidth={1.8} /></View>
          <Text style={styles.panelTitle}>Notificaciones</Text>
          <Text style={styles.panelDescription}>Estas preferencias se guardan en este dispositivo. La app aún no envía notificaciones push.</Text>
          <PreferenceSwitch
            label="Solicitudes y servicios"
            value={notifications.care}
            onChange={(care) => void updatePreference({ notifications: { care } })}
          />
          <PreferenceSwitch
            label="Mensajes"
            value={notifications.messages}
            onChange={(messages) => void updatePreference({ notifications: { messages } })}
          />
          <PreferenceSwitch
            label="Novedades de la cuenta"
            value={notifications.updates}
            onChange={(updates) => void updatePreference({ notifications: { updates } })}
            last
          />
        </View>
      );
    }

    if (page === 'language') {
      return (
        <View style={styles.pageCard}>
          <View style={styles.panelIcon}><Globe color={colors.teal} size={22} strokeWidth={1.8} /></View>
          <Text style={styles.panelTitle}>Idioma</Text>
          <Text style={styles.panelDescription}>El idioma seleccionado se aplica a los textos de la aplicación y se guarda en este dispositivo.</Text>
          {(['es', 'en'] as const).map((option) => (
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ checked: language === option }}
              key={option}
              onPress={() => {
                void setLanguage(option).catch((error) => {
                  Alert.alert(
                    translateText('No se pudo guardar', language),
                    error instanceof Error ? error.message : translateText('Intenta de nuevo.', language),
                  );
                });
              }}
              style={[styles.languageOption, option === 'en' && styles.languageOptionLast]}
            >
              <Text style={styles.rowTitle}>{languageNames[option]}</Text>
              <View style={[styles.radio, language === option && styles.radioSelected]}>
                {language === option && <View style={styles.radioDot} />}
              </View>
            </Pressable>
          ))}
        </View>
      );
    }

    if (page === 'locations') {
      return (
        <View style={styles.pageCard}>
          <View style={styles.panelIcon}><MapPin color={colors.teal} size={22} strokeWidth={1.8} /></View>
          <Text style={styles.panelTitle}>Direcciones y ubicaciones</Text>
          <Text style={styles.panelDescription}>
            {user.role === 'caregiver'
              ? user.caregiverProfile?.serviceLocation || 'Administra tu zona de servicio y ubicación desde tu perfil.'
              : 'Administra las ubicaciones de las personas mayores registradas en tu cuenta.'}
          </Text>
          <Pressable
            onPress={() => {
              if (user.role === 'family' && dependentsContent) setPage('dependents');
              else openTab(user.role === 'caregiver' ? 'profile' : 'account', onOpenLocations);
            }}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>
              {user.role === 'caregiver' ? 'Abrir ubicación de servicio' : 'Administrar ubicaciones'}
            </Text>
          </Pressable>
        </View>
      );
    }

    if (page === 'appointments') {
      return (
        <View style={styles.pageCard}>
          <View style={styles.panelIcon}><CalendarDays color={colors.teal} size={22} strokeWidth={1.8} /></View>
          <Text style={styles.panelTitle}>Mis citas y horarios</Text>
          <Text style={styles.panelDescription}>
            {user.role === 'caregiver'
              ? 'Consulta tus solicitudes, servicios y horarios en el espacio de trabajo.'
              : 'Consulta las solicitudes y servicios de cuidado de tu familia.'}
          </Text>
          <Pressable
            onPress={() => openTab(user.role === 'caregiver' ? 'clients' : 'care', onOpenAppointments)}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>
              {user.role === 'caregiver' ? 'Ver solicitudes y servicios' : 'Ver mis cuidados'}
            </Text>
          </Pressable>
        </View>
      );
    }

    if (page === 'about') {
      return (
        <View style={styles.pageCard}>
          <View style={styles.panelIcon}><Info color={colors.teal} size={22} strokeWidth={1.8} /></View>
          <Text style={styles.panelTitle}>Sobre nosotros</Text>
          <Text style={styles.panelDescription}>Cludify conecta a familias con cuidadores para organizar el cuidado de personas mayores con más confianza y claridad.</Text>
          <View style={styles.infoRow}>
            <Text style={styles.rowSubtitle}>Aplicación</Text>
            <Text style={styles.rowTitle}>Cludify</Text>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.pageCard}>
        <View style={styles.panelIcon}><HelpCircle color={colors.teal} size={22} strokeWidth={1.8} /></View>
        <Text style={styles.panelTitle}>Centro de ayuda</Text>
        <Text style={styles.panelDescription}>Puedes revisar tus datos de perfil, verificar tu conexión y volver a intentar cualquier acción que haya fallado.</Text>
        <View style={styles.helpItem}>
          <Text style={styles.rowTitle}>¿No encuentras un servicio?</Text>
          <Text style={styles.rowSubtitle}>Revisa el estado de tu solicitud en Mis citas y horarios.</Text>
        </View>
        <View style={[styles.helpItem, styles.helpItemLast]}>
          <Text style={styles.rowTitle}>¿Necesitas cambiar tus datos?</Text>
          <Text style={styles.rowSubtitle}>Abre Editar perfil desde la pantalla de Perfil.</Text>
        </View>
      </View>
    );
  };

  const title = page ? pageTitle(page) : 'Perfil';

  const screenContent = legalSection ? (
    <TermsAndConditionsScreen
      mode="readonly"
      consent={consent}
      consentLoading={!consentReady}
      initialSectionId={legalSection === 'privacy' ? 'privacy' : 'scope'}
      onBack={() => setLegalSection(null)}
      storageError={consentError}
    />
  ) : (
    <>
        <View style={styles.header}>
          <Pressable
            accessibilityLabel={translateText(page ? 'Volver' : 'Cerrar perfil', language)}
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => (page ? setPage(null) : closeSettings())}
            style={styles.backButton}
          >
            <ArrowLeft color={colors.ink} size={21} strokeWidth={1.9} />
          </Pressable>
          <Text numberOfLines={1} style={styles.headerTitle}>{title}</Text>
          <View style={styles.headerSpacer} />
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {page ? renderPage() : renderMain()}
            {!!persistenceError && (
              <Text accessibilityRole="alert" style={styles.errorText}>{persistenceError}</Text>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
        <ConfirmationModal
          confirmLabel={confirmation === 'deleteAccount' ? 'Eliminar cuenta' : 'Cerrar sesión'}
          destructive
          loading={deletingAccount}
          message={confirmation === 'deleteAccount'
            ? '¿Seguro que quieres eliminar tu cuenta? Esta acción no se puede deshacer.'
            : '¿Quieres cerrar tu sesión?'}
          onCancel={() => setConfirmation(null)}
          onConfirm={() => { void confirmAccountAction(); }}
          title={confirmation === 'deleteAccount' ? 'Eliminar cuenta' : 'Cerrar sesión'}
          visible={confirmation !== null}
        />
    </>
  );

  if (embedded) {
    return (
      <View style={styles.container}>
        {screenContent}
        <EmergencyDirectoryModal
          onClose={() => setEmergencyDirectoryOpen(false)}
          visible={visible && emergencyDirectoryOpen}
        />
      </View>
    );
  }

  return (
    <Modal
      animationType="slide"
      onRequestClose={() => (page ? setPage(null) : closeSettings())}
      visible={visible}
    >
      <SafeAreaView edges={['top', 'bottom']} style={styles.container}>
        {screenContent}
        <EmergencyDirectoryModal
          onClose={() => setEmergencyDirectoryOpen(false)}
          visible={visible && emergencyDirectoryOpen}
        />
      </SafeAreaView>
      <Modal visible={paymentsModalVisible} animationType="slide" transparent onRequestClose={() => setPaymentsModalVisible(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '80%' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '800' }}>Métodos de pago</Text>
              <Pressable onPress={() => setPaymentsModalVisible(false)}>
                <Text style={{ color: colors.primary, fontSize: 14, fontWeight: '700' }}>Cerrar</Text>
              </Pressable>
            </View>
            {cardsError ? (
              <Text style={{ color: '#ef4444', fontSize: 12, marginBottom: 10 }}>{cardsError}</Text>
            ) : null}
            <ScrollView style={{ marginBottom: 14 }}>
              {cardsLoading ? (
                <Text style={{ color: colors.secondary, fontSize: 13 }}>Cargando tarjetas...</Text>
              ) : savedCards.length === 0 ? (
                <Text style={{ color: colors.secondary, fontSize: 13 }}>No tienes tarjetas guardadas todavía.</Text>
              ) : (
                savedCards.map((card) => (
                  <View
                    key={card.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: 12,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: colors.neutral,
                      marginBottom: 8,
                    }}
                  >
                    <View>
                      <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '700' }}>
                        {String(card.marca || 'Tarjeta').toUpperCase()} •••• {card.ultimos_4}
                      </Text>
                      <Text style={{ color: colors.secondary, fontSize: 12 }}>
                        Expira {card.exp_mes}/{card.exp_anio}
                      </Text>
                    </View>
                    <Pressable onPress={() => { void handleDeleteCard(card.id); }} style={{ padding: 6 }}>
                      <Trash2 color="#ef4444" size={18} />
                    </Pressable>
                  </View>
                ))
              )}
            </ScrollView>
            <AppButton
              label={addingCard ? 'Preparando Stripe...' : 'Agregar tarjeta'}
              onPress={() => { void handleAddCard(); }}
              disabled={addingCard}
            />
          </View>
        </View>
      </Modal>
    </Modal>
  );
}

function pageTitle(page: SettingsPage) {
  const titles: Record<SettingsPage, string> = {
    profile: 'Editar perfil',
    dependents: 'Mis Personas Mayores',
    security: 'Seguridad y privacidad',
    notifications: 'Notificaciones',
    language: 'Idioma',
    locations: 'Direcciones y ubicaciones',
    appointments: 'Mis citas y horarios',
    about: 'Sobre nosotros',
    help: 'Centro de ayuda',
  };
  return titles[page];
}

function SettingsRow({
  icon,
  title,
  subtitle,
  onPress,
  last = false,
}: {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  onPress: () => void;
  last?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.settingsRow, last && styles.settingsRowLast, pressed && styles.pressed]}
    >
      <View style={styles.leadingIcon}>{icon}</View>
      <View style={styles.rowCopy}>
        <Text style={styles.rowTitle}>{title}</Text>
        {!!subtitle && <Text numberOfLines={1} style={styles.rowSubtitle}>{subtitle}</Text>}
      </View>
      <ChevronRight color={colors.line} size={19} strokeWidth={1.8} />
    </Pressable>
  );
}

function PreferenceSwitch({
  label,
  value,
  onChange,
  last = false,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  last?: boolean;
}) {
  const { language } = useAppSettings();
  return (
    <View style={[styles.preferenceRow, last && styles.preferenceRowLast]}>
      <Text style={styles.rowTitle}>{label}</Text>
      <Switch
        accessibilityLabel={translateText(label, language)}
        accessibilityRole="switch"
        accessibilityState={{ checked: value }}
        onValueChange={onChange}
        trackColor={{ false: colors.line, true: colors.teal }}
        thumbColor={colors.white}
        value={value}
      />
    </View>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  flex: { flex: 1 },
  container: { backgroundColor: colors.canvas, flex: 1 },
  header: { alignItems: 'center', flexDirection: 'row', minHeight: 54, paddingHorizontal: 18 },
  backButton: { alignItems: 'center', height: 40, justifyContent: 'center', width: 40 },
  headerTitle: { color: colors.ink, flex: 1, fontSize: 18, fontWeight: '800', marginLeft: 8 },
  headerSpacer: { width: 24 },
  content: { alignSelf: 'center', flexGrow: 1, maxWidth: 680, paddingBottom: 104, paddingHorizontal: 18, paddingTop: 10, width: '100%' },
  userCard: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 18, borderWidth: 1, flexDirection: 'row', marginBottom: 15, padding: 15 },
  editProfileHeader: { alignItems: 'center', flexDirection: 'row', marginBottom: 4 },
  editProfileIdentity: { flex: 1, marginLeft: 14 },
  dependentsPage: { flex: 1 },
  avatar: { backgroundColor: colors.tealPale, borderRadius: 31, height: 62, width: 62 },
  avatarFallback: { alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { color: colors.teal, fontSize: 25, fontWeight: '800' },
  userCopy: { flex: 1, marginLeft: 13, minWidth: 0 },
  userName: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  userEmail: { color: colors.muted, fontSize: 11, marginTop: 3 },
  roleBadge: { alignSelf: 'flex-start', backgroundColor: colors.teal, borderRadius: 12, marginTop: 7, paddingHorizontal: 9, paddingVertical: 5 },
  roleBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  dependentsCard: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 16, borderWidth: 1, flexDirection: 'row', marginBottom: 5, minHeight: 69, paddingHorizontal: 13 },
  dependentAvatars: { flexDirection: 'row', minWidth: 43 },
  dependentAvatar: { alignItems: 'center', backgroundColor: colors.tealPale, borderColor: colors.surface, borderRadius: 18, borderWidth: 2, height: 36, justifyContent: 'center', width: 36 },
  dependentAvatarOverlap: { marginLeft: -11 },
  dependentAvatarText: { color: colors.teal, fontSize: 12, fontWeight: '800' },
  sectionTitle: { color: colors.muted, fontSize: 12, fontWeight: '700', marginBottom: 8, marginTop: 15 },
  groupCard: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 16, borderWidth: 1, paddingHorizontal: 12 },
  settingsRow: { alignItems: 'center', borderBottomColor: colors.line, borderBottomWidth: 1, flexDirection: 'row', minHeight: 58, paddingVertical: 8 },
  settingsRowLast: { borderBottomWidth: 0 },
  appearanceHeader: { alignItems: 'center', flexDirection: 'row', minHeight: 60, paddingTop: 6 },
  themeOptions: { alignSelf: 'stretch', backgroundColor: colors.canvas, borderRadius: 13, flexDirection: 'row', gap: 4, marginBottom: 12, padding: 4 },
  themeOption: { alignItems: 'center', borderRadius: 10, flex: 1, justifyContent: 'center', minHeight: 44, paddingHorizontal: 4 },
  themeOptionSelected: { backgroundColor: colors.teal },
  themeOptionText: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  themeOptionTextSelected: { color: colors.white },
  leadingIcon: { alignItems: 'center', backgroundColor: colors.tealPale, borderRadius: 20, height: 38, justifyContent: 'center', marginRight: 11, width: 38 },
  rowCopy: { flex: 1, minWidth: 0 },
  rowTitle: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  rowSubtitle: { color: colors.muted, fontSize: 10, lineHeight: 15, marginTop: 3 },
  pressed: { opacity: 0.72 },
  pageCard: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 18, borderWidth: 1, padding: 17 },
  panelIcon: { alignItems: 'center', backgroundColor: colors.tealPale, borderRadius: 24, height: 48, justifyContent: 'center', marginBottom: 14, width: 48 },
  panelTitle: { color: colors.ink, fontSize: 19, fontWeight: '800' },
  panelDescription: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 7 },
  input: { backgroundColor: colors.canvas, borderColor: colors.line, borderRadius: 12, borderWidth: 1, color: colors.ink, fontSize: 14, marginTop: 12, minHeight: 48, paddingHorizontal: 13 },
  errorText: { color: colors.tealDark, fontSize: 11, lineHeight: 16, marginTop: 9 },
  primaryButton: { alignItems: 'center', backgroundColor: colors.teal, borderRadius: 12, justifyContent: 'center', marginTop: 15, minHeight: 48, paddingHorizontal: 14 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700', textAlign: 'center' },
  disabled: { opacity: 0.6 },
  preferenceRow: { alignItems: 'center', borderBottomColor: colors.line, borderBottomWidth: 1, flexDirection: 'row', justifyContent: 'space-between', minHeight: 57 },
  preferenceRowLast: { borderBottomWidth: 0 },
  languageOption: { alignItems: 'center', borderBottomColor: colors.line, borderBottomWidth: 1, flexDirection: 'row', justifyContent: 'space-between', minHeight: 55 },
  languageOptionLast: { borderBottomWidth: 0 },
  radio: { alignItems: 'center', borderColor: colors.line, borderRadius: 10, borderWidth: 1.5, height: 20, justifyContent: 'center', width: 20 },
  radioSelected: { borderColor: colors.teal },
  radioDot: { backgroundColor: colors.teal, borderRadius: 5, height: 10, width: 10 },
  infoRow: { borderTopColor: colors.line, borderTopWidth: 1, marginTop: 18, paddingTop: 13 },
  helpItem: { borderBottomColor: colors.line, borderBottomWidth: 1, marginTop: 15, paddingBottom: 13 },
  helpItemLast: { borderBottomWidth: 0, paddingBottom: 0 },
}));
