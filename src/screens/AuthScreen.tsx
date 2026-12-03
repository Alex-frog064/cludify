import { useState } from 'react';
import { colors as themeColors, createThemedStyles } from '../theme';
import { Image } from 'expo-image';
import { ActivityIndicator, Modal, Pressable, ScrollView, useWindowDimensions, View, StyleSheet } from 'react-native';
import { LocalizedText as Text, LocalizedTextInput as TextInput } from '../components/LocalizedText';
import { AppButton } from '../components/AppButton';
import { FormField } from '../components/FormField';
import { OfflineBanner } from '../components/OfflineBanner';
import { z } from 'zod';
import { ScreenTransition } from '../components/ScreenTransition';
import { AppScreen } from '../components/AppScreen';
import { getCuidadores, loginUser, recuperarPassword, registerUser, restablecerPassword } from '../api/auth';
import { getCurrentServiceLocation } from '../utils/currentServiceLocation';
import { AccountRole, Coordinates, UserAccount } from '../types';

type AuthMode = 'login' | 'signup';
type ValidatedField = 'name' | 'phone' | 'password' | 'identificationNumber' | 'rfc';

const PHONE_MAX_LENGTH = 10;
const LICENSE_MIN_LENGTH = 7;
const LICENSE_MAX_LENGTH = 8;
const RFC_MIN_LENGTH = 12;
const RFC_MAX_LENGTH = 13;
const PASSWORD_MAX_LENGTH = 72;
const EMAIL_MAX_LENGTH = 254;
const authFormSchema = z.object({
  isSignup: z.boolean(),
  isCaregiverSignup: z.boolean(),
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  password: z.string(),
  professionalTitle: z.string(),
  serviceLocation: z.string(),
  identificationNumber: z.string(),
  rfc: z.string(),
}).superRefine((values, context) => {
  const email = values.email.trim().toLowerCase();
  const password = values.password.trim();
  const issue = (path: string, message: string) => context.addIssue({ code: 'custom', path: [path], message });

  if (!email || email.length > EMAIL_MAX_LENGTH || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    issue('email', !email || !email.includes('@') || !email.includes('.')
      ? 'Escribe un correo electrónico válido.'
      : email.length > EMAIL_MAX_LENGTH
        ? `El correo no puede exceder ${EMAIL_MAX_LENGTH} caracteres.`
        : 'Escribe un correo electrónico válido.');
  }
  if (password.length < 8) issue('password', 'La contraseña debe tener al menos 8 caracteres.');
  else if (password.length > PASSWORD_MAX_LENGTH) issue('password', `La contraseña no puede exceder ${PASSWORD_MAX_LENGTH} caracteres.`);

  if (!values.isSignup) return;
  if (!values.name.trim()) issue('name', 'Ingresa tu nombre completo.');
  if (!/^\d{10}$/.test(values.phone)) issue('phone', `El teléfono debe tener exactamente ${PHONE_MAX_LENGTH} dígitos.`);
  if (!values.isCaregiverSignup) return;
  if (!values.professionalTitle.trim()) issue('professionalTitle', 'Escribe tu título profesional.');
  if (!values.serviceLocation.trim()) issue('serviceLocation', 'Escribe la zona donde ofreces cuidados.');
  if (!/^\d{7,8}$/.test(values.identificationNumber)) {
    issue('identificationNumber', `La cédula debe tener entre ${LICENSE_MIN_LENGTH} y ${LICENSE_MAX_LENGTH} dígitos.`);
  }
  if (!/^[a-zA-Z0-9]{12,13}$/.test(values.rfc)) {
    issue('rfc', `El RFC debe tener entre ${RFC_MIN_LENGTH} y ${RFC_MAX_LENGTH} caracteres alfanuméricos.`);
  }
});
const authColors = {
  get primary() { return themeColors.teal; },
  get secondary() { return themeColors.secondary; },
  get ink() { return themeColors.ink; },
  get light() { return themeColors.tealPale; },
  get neutral() { return themeColors.line; },
  get surface() { return themeColors.surface; },
  get white() { return themeColors.white; },
  get canvas() { return themeColors.canvas; },
};

type Props = {
  mode: AuthMode;
  onBack: () => void;
  onChangeMode: (mode: AuthMode) => void;
  onComplete: (user: UserAccount) => void;
};

export function AuthScreen({ mode, onBack, onChangeMode, onComplete }: Props) {
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const compactLayout = windowHeight < 700;
  const horizontalPadding = Math.max(16, Math.min(24, windowWidth * 0.055));
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [nameError, setNameError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [identificationNumberError, setIdentificationNumberError] = useState('');
  const [rfcError, setRfcError] = useState('');
  const [professionalTitle, setProfessionalTitle] = useState('');
  const [serviceLocation, setServiceLocation] = useState('');
  const [serviceCoordinates, setServiceCoordinates] = useState<Coordinates | undefined>();
  const [identificationNumber, setIdentificationNumber] = useState('');
  const [rfc, setRfc] = useState('');
  const [role, setRole] = useState<AccountRole>('family');
  const [error, setError] = useState('');
  const [recoveryMessage, setRecoveryMessage] = useState('');
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryError, setRecoveryError] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const isSignup = mode === 'signup';
  const isCaregiverSignup = isSignup && role === 'caregiver';

  const updateValidatedField = (field: ValidatedField, value: string) => {
    setError('');
    if (field === 'name') {
      const cleaned = value.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]/g, '');
      setName(cleaned);
      setNameError(
        value !== cleaned
          ? 'El nombre solo puede incluir letras y espacios.'
          : cleaned.trim()
            ? ''
            : 'Ingresa tu nombre completo.',
      );
      return;
    }

    if (field === 'phone') {
      const digits = value.replace(/\D/g, '');
      setPhone(digits.slice(0, PHONE_MAX_LENGTH));
      setPhoneError(
        /\D/.test(value)
          ? 'El teléfono solo puede incluir dígitos.'
          : digits.length > PHONE_MAX_LENGTH
            ? `El teléfono admite máximo ${PHONE_MAX_LENGTH} dígitos.`
            : digits.length > 0 && digits.length < PHONE_MAX_LENGTH
              ? `Ingresa los ${PHONE_MAX_LENGTH} dígitos del teléfono.`
              : digits.length === 0
                ? 'El teléfono es obligatorio.'
                : '',
      );
      return;
    }

    if (field === 'password') {
      const trimmed = value;
      setPassword(trimmed);
      setPasswordError(
        trimmed.length === 0
          ? 'La contraseña es obligatoria.'
          : trimmed.length < 8
            ? 'La contraseña debe tener al menos 8 caracteres.'
            : trimmed.length > PASSWORD_MAX_LENGTH
              ? `La contraseña no puede exceder ${PASSWORD_MAX_LENGTH} caracteres.`
              : '',
      );
      return;
    }

    if (field === 'identificationNumber') {
      const digits = value.replace(/\D/g, '');
      setIdentificationNumber(digits.slice(0, LICENSE_MAX_LENGTH));
      setIdentificationNumberError(
        /\D/.test(value)
          ? 'La cédula profesional solo puede incluir dígitos.'
          : digits.length > LICENSE_MAX_LENGTH
            ? `La cédula admite máximo ${LICENSE_MAX_LENGTH} dígitos.`
            : digits.length === 0
              ? 'La cédula profesional es obligatoria.'
              : digits.length < LICENSE_MIN_LENGTH
                ? `La cédula debe tener entre ${LICENSE_MIN_LENGTH} y ${LICENSE_MAX_LENGTH} dígitos.`
                : '',
      );
      return;
    }

    const alphanumeric = value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    setRfc(alphanumeric.slice(0, RFC_MAX_LENGTH));
    setRfcError(
      /[^a-zA-Z0-9]/.test(value)
        ? 'El RFC solo puede incluir letras y números.'
        : alphanumeric.length > RFC_MAX_LENGTH
          ? `El RFC admite máximo ${RFC_MAX_LENGTH} caracteres.`
          : alphanumeric.length === 0
            ? 'El RFC es obligatorio.'
            : alphanumeric.length < RFC_MIN_LENGTH
              ? `El RFC debe tener entre ${RFC_MIN_LENGTH} y ${RFC_MAX_LENGTH} caracteres.`
              : '',
    );
  };

  const handlePasswordRecovery = async () => {
    const correo = email.trim().toLowerCase();
    if (!correo || !correo.includes('@') || !correo.includes('.')) {
      setError('Escribe tu correo antes de solicitar la recuperación.');
      return;
    }
    setError('');
    setRecoveryError('');
    setLoading(true);
    try {
      const res = await recuperarPassword(correo);
      setResetToken(res.token_demo ?? '');
      setNewPassword('');
      setConfirmPassword('');
      setRecoveryMessage(res.mensaje);
      setShowRecoveryModal(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo iniciar la recuperación.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setRecoveryError('');
    const tokenTrim = resetToken.trim();
    if (!tokenTrim) {
      setRecoveryError('Ingresa el código de recuperación.');
      return;
    }
    if (newPassword.length < 8 || newPassword.length > PASSWORD_MAX_LENGTH) {
      setRecoveryError(`La nueva contraseña debe tener entre 8 y ${PASSWORD_MAX_LENGTH} caracteres.`);
      return;
    }
    if (newPassword !== confirmPassword) {
      setRecoveryError('Las contraseñas no coinciden.');
      return;
    }
    setResetLoading(true);
    try {
      const res = await restablecerPassword(tokenTrim, newPassword);
      setShowRecoveryModal(false);
      setPassword('');
      setPasswordError('');
      setRecoveryMessage(res.mensaje || 'Contraseña actualizada. Inicia sesión con tu nueva contraseña.');
    } catch (e) {
      setRecoveryError(e instanceof Error ? e.message : 'No se pudo restablecer la contraseña.');
    } finally {
      setResetLoading(false);
    }
  };

  const submit = async () => {
    setError('');
    setNameError('');
    setPhoneError('');
    setPasswordError('');
    setIdentificationNumberError('');
    setRfcError('');
    const validation = authFormSchema.safeParse({
      isSignup,
      isCaregiverSignup,
      name,
      email,
      phone,
      password,
      professionalTitle,
      serviceLocation,
      identificationNumber,
      rfc,
    });
    if (!validation.success) {
      let formError = '';
      validation.error.issues.forEach(({ path, message }) => {
        switch (path[0]) {
          case 'name':
            setNameError(message);
            break;
          case 'phone':
            setPhoneError(message);
            break;
          case 'password':
            setPasswordError(message);
            break;
          case 'identificationNumber':
            setIdentificationNumberError(
              identificationNumber.trim()
                ? message
                : 'La cédula profesional es obligatoria.',
            );
            break;
          case 'rfc':
            setRfcError(rfc.trim() ? message : 'El RFC es obligatorio.');
            break;
          default:
            formError ||= message;
        }
      });
      if (formError) setError(formError);
      return;
    }

    setLoading(true);
    const correo = validation.data.email.trim().toLowerCase();
    const payloadBase = {
      correo,
      password: validation.data.password.trim(),
    };

    try {
      const response = isSignup
        ? await registerUser({
            ...payloadBase,
            rol: role === 'caregiver' ? 'cuidador' : 'familiar',
            nombre: name.trim(),
            telefono: phone.trim(),
          })
        : await loginUser(payloadBase);

      const data = (response && typeof response === 'object' ? response : {}) as Record<string, any>;
      const user = (data.usuario ?? data.user ?? data.data ?? data) as Record<string, any>;
      const apiRole = String(user.rol ?? user.role ?? (isSignup ? role : 'family')).toLowerCase();
      const userId = typeof user.id === 'number' ? user.id : typeof data.id === 'number' ? data.id : undefined;
      const token =
        [data.token, data.access_token, data.jwt, data.accessToken, user.token, user.access_token, (data.data as any)?.token]
          .find((v): v is string => typeof v === 'string' && v.length > 0);
      let resolvedRole: AccountRole = isSignup
        ? role
        : apiRole === 'cuidador' || apiRole === 'caregiver'
          ? 'caregiver'
          : 'family';

      let caregiverProfile: UserAccount['caregiverProfile'] | undefined;
      let caregiverPhotoUrl: string | undefined;
      if (userId) {
        try {
          const cuidadores = await getCuidadores(token);
          const found = cuidadores.find((c) => Number(c.usuario_id) === userId);
          if (found) {
            resolvedRole = 'caregiver';
            if (typeof found.foto_url === 'string' && found.foto_url.length > 0) {
              caregiverPhotoUrl = found.foto_url;
            }
            caregiverProfile = {
              apiId: Number(found.id),
              identificationNumber: String(found.cedula ?? ''),
              rfc: String(found.rfc ?? ''),
              professionalTitle: String(found.titulo ?? ''),
              serviceLocation: '',
              description: String(found.descripcion ?? ''),
              yearsExperience: Number(found.anios_experiencia ?? 0),
              hourlyRate: Number(found.tarifa_hora ?? 0),
              specialties: String(found.especialidades ?? '').split(',').map((x) => x.trim()).filter(Boolean),
              availability: { days: [], startTime: '08:00', endTime: '17:00' },
              disponible: Boolean(found.disponible) && Boolean(found.verificado),
              verificado: Boolean(found.verificado),
            };
          }
        } catch {
          // ignorar: usamos rol devuelto por auth
        }
      }

      onComplete({
        id: userId,
        token,
        name: String(user.nombre ?? user.name ?? (isSignup ? name.trim() : correo.split('@')[0])),
        email: String(user.correo ?? user.email ?? correo),
        phone: String(user.telefono ?? user.phone ?? phone.trim()),
        role: resolvedRole,
        ...(caregiverPhotoUrl ? { photoUri: caregiverPhotoUrl, profilePhotoUri: caregiverPhotoUrl } : {}),
        caregiverProfile,
        ...(isCaregiverSignup
          ? {
              caregiverSetupDraft: {
                identificationNumber: identificationNumber.trim(),
                rfc: rfc.trim().toUpperCase(),
                professionalTitle: professionalTitle.trim(),
                serviceLocation: serviceLocation.trim(),
                serviceCoordinates,
              },
            }
          : {}),
      });
    } catch (e) {
      const message = e instanceof Error ? e.message : 'No se pudo completar la solicitud.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const changeMode = () => {
    setError('');
    setRecoveryMessage('');
    setNameError('');
    setPhoneError('');
    setPasswordError('');
    setIdentificationNumberError('');
    setRfcError('');
    if (!isSignup) setRole('caregiver');
    onChangeMode(isSignup ? 'login' : 'signup');
  };

  const loadCurrentLocation = async () => {
    setLocating(true);
    setError('');
    try {
      const result = await getCurrentServiceLocation();
      if (!result.granted) {
        setError('Permite el acceso a tu ubicación o escribe tu zona manualmente.');
        return;
      }
      setServiceLocation(result.label);
      setServiceCoordinates(result.coordinates);
    } catch (locationError) {
      setError(
        locationError instanceof Error
          ? `No se pudo obtener la ubicación: ${locationError.message}`
          : 'No se pudo obtener la ubicación. Escribe tu zona manualmente.',
      );
    } finally {
      setLocating(false);
    }
  };

  return (
    <ScreenTransition style={styles.screen}>
      <AppScreen
        background={(
          <Image
            accessible={false}
            contentFit="cover"
            source={require('../IMG/login.png')}
            style={StyleSheet.absoluteFill}
          />
        )}
        backgroundColor="#0B5BC3"
        keyboardAware
        navigationBarStyle="dark"
        statusBarStyle="light"
      >
        <Pressable accessibilityLabel="Volver" accessibilityRole="button" onPress={onBack} style={styles.back}>
          <Text style={styles.backText}>{'‹'}</Text>
        </Pressable>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: horizontalPadding,
              paddingVertical: compactLayout ? 8 : 16,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={styles.scrollView}
        >
            {!isSignup ? <View style={styles.loginSpacer} /> : null}
            <View style={[
              styles.formPanel,
              !isSignup && styles.loginFormPanel,
              compactLayout && styles.compactFormPanel,
              compactLayout && !isSignup && styles.compactLoginFormPanel,
            ]}>
              <View style={styles.brandLockup}>
                {isSignup && (
                  <View style={styles.brandMark}><Text style={styles.brandMarkText}>Q</Text></View>
                )}
                <Text style={[styles.brand, !isSignup && styles.loginBrand, !isSignup && styles.loginText]}>
                  Qualify
                </Text>
              </View>
              <Text style={[styles.eyebrow, !isSignup && styles.loginText]}>
                {isSignup ? 'ÚNETE A QUALIFY' : 'TU ESPACIO DE CONFIANZA'}
              </Text>
              <Text style={[styles.title, compactLayout && styles.compactTitle, !isSignup && styles.loginText]}>
                {isSignup ? 'Crea tu cuenta' : 'Qué gusto verte'}
              </Text>
              {isSignup && (
                <Text style={styles.subtitle}>
                  {role === 'caregiver'
                    ? 'Completa tu cuenta y los datos de tu perfil profesional para continuar.'
                    : 'Elige cómo quieres usar Qualify. Podrás completar tu perfil después.'}
                </Text>
              )}

              {isSignup && (
                <>
                  <Text style={styles.label}>Quiero registrarme como</Text>
                  <View style={styles.roleRow}>
                    <RoleOption
                      active={role === 'family'}
                      description="Busco cuidado para mi familia"
                      icon="F"
                      label="Familia"
                      onPress={() => setRole('family')}
                    />
                    <RoleOption
                      active={role === 'caregiver'}
                      description="Quiero ofrecer mis servicios"
                      icon="C"
                      label="Cuidador"
                      onPress={() => setRole('caregiver')}
                    />
                  </View>
                  <Text style={styles.sectionTitle}>Cuenta</Text>
                  <Input
                    error={nameError}
                    label="Nombre completo"
                    value={name}
                    onChangeText={(value) => updateValidatedField('name', value)}
                    placeholder="Tu nombre"
                  />
                  <Input
                    autoCapitalize="none"
                    keyboardType="email-address"
                    label="Correo electrónico"
                    value={email}
                    onChangeText={(value) => {
                      setEmail(value);
                      setError('');
                    }}
                    placeholder="nombre@correo.com"
                  />
                  <Input
                    error={phoneError}
                    keyboardType="phone-pad"
                    label="Teléfono"
                    value={phone}
                    onChangeText={(value) => updateValidatedField('phone', value)}
                    placeholder="10 dígitos"
                  />
                  <Input
                    error={passwordError}
                    label="Contraseña"
                    value={password}
                    onChangeText={(value) => updateValidatedField('password', value)}
                    placeholder="Mínimo 8 caracteres"
                    secureTextEntry
                  />
                  {isCaregiverSignup && (
                    <>
                      <Text style={styles.sectionTitle}>Perfil Profesional</Text>
                      <Input
                        label="Título profesional"
                        value={professionalTitle}
                        onChangeText={(value) => {
                          setProfessionalTitle(value);
                          setError('');
                        }}
                        placeholder="Ej. Cuidadora de personas mayores"
                      />
                      <Input
                        label="Zona donde ofreces cuidados"
                        value={serviceLocation}
                        onChangeText={(value) => {
                          setServiceLocation(value);
                          setServiceCoordinates(undefined);
                          setError('');
                        }}
                        placeholder="Ej. Del Valle, Benito Juárez, CDMX"
                      />
                      <Pressable
                        accessibilityRole="button"
                        disabled={locating}
                        onPress={() => void loadCurrentLocation()}
                        style={[styles.locationButton, locating && styles.primaryButtonDisabled]}
                      >
                        {locating ? (
                          <ActivityIndicator color={authColors.primary} size="small" />
                        ) : (
                          <Text style={styles.locationButtonText}>Usar mi ubicación actual</Text>
                        )}
                      </Pressable>
                      <Input
                        keyboardType="number-pad"
                        label="Cédula profesional"
                        value={identificationNumber}
                        onChangeText={(value) => updateValidatedField('identificationNumber', value)}
                        placeholder="Número de cédula"
                        error={identificationNumberError}
                      />
                      <Input
                        autoCapitalize="characters"
                        error={rfcError}
                        label="RFC"
                        value={rfc}
                        onChangeText={(value) => updateValidatedField('rfc', value)}
                        placeholder="Ej. XAXX010101000"
                      />
                    </>
                  )}
                </>
              )}
              {!isSignup && (
                <Input
                  autoCapitalize="none"
                  keyboardType="email-address"
                  label="Correo electrónico"
                  lightLabel
                  value={email}
                  onChangeText={(value) => {
                    setEmail(value);
                    setError('');
                  }}
                  placeholder="nombre@correo.com"
                />
              )}
              {!isSignup && (
                <Input
                  error={passwordError}
                  label="Contraseña"
                  lightLabel
                  value={password}
                  onChangeText={(value) => updateValidatedField('password', value)}
                  placeholder="Mínimo 8 caracteres"
                  secureTextEntry
                />
              )}
              {!isSignup && (
                <Pressable
                  accessibilityRole="button"
                  onPress={handlePasswordRecovery}
                  style={styles.recoveryLink}
                >
                  <Text style={[styles.switchLink, !isSignup && styles.loginText]}>
                    ¿Olvidaste tu contraseña?
                  </Text>
                </Pressable>
              )}
              {!!recoveryMessage && (
                <Text
                  accessibilityRole="alert"
                  style={[styles.recoveryMessage, !isSignup && styles.loginText]}
                >
                  {recoveryMessage}
                </Text>
              )}
              {!!error && <Text accessibilityRole="alert" style={[styles.error, !isSignup && styles.loginText]}>{error}</Text>}
              <AppButton
                label={isCaregiverSignup ? 'Continuar con mi perfil' : isSignup ? 'Crear cuenta' : 'Iniciar sesión'}
                loading={loading}
                onPress={submit}
                style={styles.primaryButton}
                labelStyle={styles.primaryText}
              />
              <View style={styles.switchLine}>
                <Text style={[styles.switchText, !isSignup && styles.loginText]}>
                  {isSignup ? '¿Ya tienes una cuenta?' : '¿Aún no tienes cuenta?'}
                </Text>
                <Pressable accessibilityRole="button" onPress={changeMode}>
                  <Text style={[styles.switchLink, !isSignup && styles.loginText]}>
                    {isSignup ? ' Inicia sesión' : ' Regístrate como cuidador'}
                  </Text>
                </Pressable>
              </View>
            </View>
        </ScrollView>
        <OfflineBanner />
      </AppScreen>

      <Modal animationType="fade" transparent visible={showRecoveryModal} onRequestClose={() => setShowRecoveryModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Restablecer contraseña</Text>
            <Text style={styles.modalSubtitle}>
              {resetToken
                ? 'Código generado para tu cuenta. Escribe tu nueva contraseña.'
                : 'Revisa tu correo, pega el código de recuperación y escribe tu nueva contraseña.'}
            </Text>

            <Text style={styles.label}>Código de recuperación</Text>
            <TextInput
              autoCapitalize="none"
              onChangeText={setResetToken}
              placeholder="Pega tu código aquí"
              placeholderTextColor={authColors.secondary}
              style={styles.input}
              value={resetToken}
            />

            <Text style={[styles.label, { marginTop: 12 }]}>Nueva contraseña</Text>
            <TextInput
              maxLength={PASSWORD_MAX_LENGTH}
              onChangeText={setNewPassword}
              placeholder="Mínimo 8 caracteres"
              placeholderTextColor={authColors.secondary}
              secureTextEntry
              style={styles.input}
              value={newPassword}
            />

            <Text style={[styles.label, { marginTop: 12 }]}>Confirmar contraseña</Text>
            <TextInput
              maxLength={PASSWORD_MAX_LENGTH}
              onChangeText={setConfirmPassword}
              placeholder="Repite la nueva contraseña"
              placeholderTextColor={authColors.secondary}
              secureTextEntry
              style={styles.input}
              value={confirmPassword}
            />

            {!!recoveryError && <Text style={styles.modalError}>{recoveryError}</Text>}

            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                disabled={resetLoading}
                onPress={() => setShowRecoveryModal(false)}
                style={styles.modalCancelButton}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={resetLoading}
                onPress={handleResetPassword}
                style={[styles.modalConfirmButton, resetLoading && styles.primaryButtonDisabled]}
              >
                {resetLoading ? (
                  <ActivityIndicator color={authColors.white} />
                ) : (
                  <Text style={styles.primaryText}>Guardar</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenTransition>
  );
}

type InputProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  error?: string;
  lightLabel?: boolean;
  secureTextEntry?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'characters';
  keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'number-pad';
};

function Input({ label, error, lightLabel = false, ...inputProps }: InputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <FormField
      {...inputProps}
      error={error}
      label={label}
      lightLabel={lightLabel}
      onBlur={() => setFocused(false)}
      onFocus={() => setFocused(true)}
      inputStyle={[styles.input, focused && styles.inputFocused]}
    />
  );
}

function RoleOption({
  active,
  description,
  icon,
  label,
  onPress,
}: {
  active: boolean;
  description: string;
  icon: string;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.roleOption, active && styles.activeRoleOption]}
    >
      <Text style={[styles.roleIcon, active && styles.activeRoleIcon]}>{icon}</Text>
      <Text style={styles.roleLabel}>{label}</Text>
      <Text style={styles.roleDescription}>{description}</Text>
    </Pressable>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  screen: { backgroundColor: authColors.canvas, flex: 1 },
  back: {
    alignItems: 'center',
    backgroundColor: authColors.surface,
    borderColor: authColors.neutral,
    borderRadius: 21,
    borderWidth: 1,
    elevation: 3,
    height: 42,
    justifyContent: 'center',
    left: 20,
    position: 'absolute',
    top: 16,
    width: 42,
    zIndex: 2,
  },
  backText: { color: authColors.ink, fontSize: 32, lineHeight: 36, marginTop: -4 },
  scrollView: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'space-between' },
  loginSpacer: { flexGrow: 1, minHeight: 0 },
  formPanel: {
    alignSelf: 'center',
    backgroundColor: authColors.surface,
    borderRadius: 26,
    marginBottom: 12,
    maxWidth: 480,
    paddingHorizontal: 25,
    paddingBottom: 22,
    paddingTop: 22,
    width: '100%',
  },
  compactFormPanel: { paddingBottom: 15, paddingHorizontal: 18, paddingTop: 16 },
  compactLoginFormPanel: {
    backgroundColor: 'rgba(6, 43, 98, 0.78)',
    borderColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: 22,
    borderWidth: 1,
  },
  loginFormPanel: { backgroundColor: 'transparent', borderRadius: 0 },
  loginBrand: { marginLeft: 0 },
  loginText: { color: authColors.white },
  brandLockup: { alignItems: 'center', flexDirection: 'row', justifyContent: 'center', marginBottom: 18 },
  brandMark: { alignItems: 'center', backgroundColor: authColors.light, borderRadius: 13, height: 34, justifyContent: 'center', width: 34 },
  brandMarkText: { color: authColors.ink, fontSize: 19, fontWeight: '800' },
  brand: { color: authColors.ink, fontSize: 17, fontWeight: '800', marginLeft: 9 },
  eyebrow: { color: authColors.secondary, fontSize: 10, fontWeight: '800', letterSpacing: 1.2, textAlign: 'center' },
  title: { color: authColors.ink, fontSize: 28, fontWeight: '800', marginTop: 8, textAlign: 'center' },
  compactTitle: { fontSize: 24, marginTop: 6 },
  subtitle: { color: authColors.secondary, fontSize: 13, lineHeight: 20, marginBottom: 20, marginTop: 8, textAlign: 'center' },
  roleRow: { flexDirection: 'row', marginBottom: 18 },
  roleOption: { alignItems: 'center', backgroundColor: authColors.surface, borderColor: authColors.neutral, borderRadius: 13, borderWidth: 1, flex: 1, marginRight: 8, minHeight: 105, paddingHorizontal: 8, paddingVertical: 11 },
  activeRoleOption: { backgroundColor: authColors.light, borderColor: authColors.primary },
  roleIcon: { color: authColors.secondary, fontSize: 20 },
  activeRoleIcon: { color: authColors.primary },
  roleLabel: { color: authColors.ink, fontSize: 12, fontWeight: '800', marginTop: 4 },
  roleDescription: { color: authColors.secondary, fontSize: 9, lineHeight: 13, marginTop: 4, textAlign: 'center' },
  sectionTitle: { color: authColors.primary, fontSize: 14, fontWeight: '800', marginBottom: 13, marginTop: 3 },
  inputGroup: { marginBottom: 14 },
  label: { color: authColors.ink, fontSize: 12, fontWeight: '700', marginBottom: 7 },
  input: { backgroundColor: authColors.surface, borderColor: authColors.neutral, borderRadius: 14, borderWidth: 1, color: authColors.ink, fontSize: 14, height: 52, paddingHorizontal: 15 },
  inputFocused: { borderColor: authColors.secondary },
  fieldError: { color: authColors.ink, fontSize: 11, lineHeight: 15, marginTop: 5 },
  recoveryLink: { alignSelf: 'flex-end', marginBottom: 14, marginTop: -5, paddingVertical: 3 },
  recoveryMessage: { color: authColors.secondary, fontSize: 11, lineHeight: 16, marginBottom: 12 },
  locationButton: { alignSelf: 'flex-start', backgroundColor: authColors.light, borderRadius: 10, marginBottom: 15, marginTop: -7, paddingHorizontal: 13, paddingVertical: 11 },
  locationButtonText: { color: authColors.primary, fontSize: 11, fontWeight: '700' },
  error: { color: authColors.ink, fontSize: 12, marginBottom: 12 },
  primaryButton: { alignItems: 'center', backgroundColor: authColors.primary, borderRadius: 14, marginTop: 8, minHeight: 52, justifyContent: 'center', paddingVertical: 14 },
  primaryButtonDisabled: { opacity: 0.7 },
  primaryText: { color: authColors.white, fontSize: 14, fontWeight: '800' },
  switchLine: { alignItems: 'center', flexDirection: 'row', justifyContent: 'center', marginTop: 23 },
  switchText: { color: authColors.secondary, fontSize: 12 },
  switchLink: { color: authColors.secondary, fontSize: 12, fontWeight: '800' },
  modalBackdrop: {
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: authColors.surface,
    borderRadius: 22,
    maxWidth: 420,
    padding: 22,
    width: '100%',
  },
  modalTitle: { color: authColors.ink, fontSize: 19, fontWeight: '800' },
  modalSubtitle: { color: authColors.secondary, fontSize: 12, lineHeight: 18, marginBottom: 14, marginTop: 6 },
  modalError: { color: '#b91c1c', fontSize: 12, marginTop: 10 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  modalCancelButton: {
    alignItems: 'center',
    borderColor: authColors.neutral,
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
    minHeight: 46,
  },
  modalCancelText: { color: authColors.ink, fontSize: 13, fontWeight: '700' },
  modalConfirmButton: {
    alignItems: 'center',
    backgroundColor: authColors.primary,
    borderRadius: 12,
    flex: 1,
    justifyContent: 'center',
    minHeight: 46,
  },
}));
