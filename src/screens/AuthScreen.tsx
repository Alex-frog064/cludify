import { useRef, useState, type ComponentRef } from 'react';
import { colors as themeColors, createThemedStyles } from '../theme';
import { Image } from 'expo-image';
import { ActivityIndicator, Modal, Pressable, ScrollView, TextInput as NativeTextInput, useWindowDimensions, View, StyleSheet } from 'react-native';
import { LocalizedText as Text, LocalizedTextInput as TextInput } from '../components/LocalizedText';
import { AppInput, AuthBanner, PasswordInput, PasswordStrength, PrimaryButton } from '../components/AuthFormComponents';
import { OfflineBanner } from '../components/OfflineBanner';
import { z } from 'zod';
import { ArrowLeft, BriefcaseBusiness, IdCard, Mail, MapPin, Phone, UserRound, type LucideIcon } from 'lucide-react-native';
import { ScreenTransition } from '../components/ScreenTransition';
import { AppScreen } from '../components/AppScreen';
import { getCuidadores, loginUser, recuperarPassword, registerUser, restablecerPassword } from '../api/auth';
import { getCurrentServiceLocation } from '../utils/currentServiceLocation';
import { AccountRole, Coordinates, UserAccount } from '../types';

type AuthMode = 'login' | 'signup';
type AuthField =
  | 'name'
  | 'email'
  | 'phone'
  | 'password'
  | 'confirmPassword'
  | 'professionalTitle'
  | 'serviceLocation'
  | 'identificationNumber'
  | 'rfc';
type AuthValues = {
  isSignup: boolean;
  isCaregiverSignup: boolean;
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  professionalTitle: string;
  serviceLocation: string;
  identificationNumber: string;
  rfc: string;
};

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
  confirmPassword: z.string(),
  professionalTitle: z.string(),
  serviceLocation: z.string(),
  identificationNumber: z.string(),
  rfc: z.string(),
}).superRefine((values, context) => {
  const email = values.email.trim().toLowerCase();
  const password = values.password.trim();
  const issue = (path: string, message: string) => context.addIssue({ code: 'custom', path: [path], message });

  if (!email || email.length > EMAIL_MAX_LENGTH || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    issue('email', !email
      ? 'Ingresa tu correo electrónico.'
      : email.length > EMAIL_MAX_LENGTH
        ? `El correo no puede exceder ${EMAIL_MAX_LENGTH} caracteres.`
        : 'El correo no tiene un formato válido (ej. nombre@correo.com).');
  }
  if (!password) issue('password', 'Ingresa tu contraseña.');
  else if (password.length < 8) issue('password', 'La contraseña debe tener al menos 8 caracteres.');
  else if (password.length > PASSWORD_MAX_LENGTH) issue('password', `La contraseña no puede exceder ${PASSWORD_MAX_LENGTH} caracteres.`);

  if (!values.isSignup) return;
  if (password.length >= 8 && !/[A-ZÁÉÍÓÚÜÑ]/.test(password)) issue('password', 'Incluye al menos una letra mayúscula.');
  else if (password.length >= 8 && !/\d/.test(password)) issue('password', 'Incluye al menos un número.');
  if (!values.confirmPassword) issue('confirmPassword', 'Confirma tu contraseña.');
  else if (values.confirmPassword !== values.password) issue('confirmPassword', 'Las contraseñas no coinciden.');
  if (!values.name.trim()) issue('name', 'Ingresa tu nombre completo.');
  if (!values.phone.trim()) issue('phone', 'Ingresa tu teléfono.');
  else if (!/^\d{10}$/.test(values.phone)) issue('phone', `El teléfono debe tener exactamente ${PHONE_MAX_LENGTH} dígitos.`);
  if (!values.isCaregiverSignup) return;
  if (!values.professionalTitle.trim()) issue('professionalTitle', 'Escribe tu título profesional.');
  if (!values.serviceLocation.trim()) issue('serviceLocation', 'Escribe la zona donde ofreces cuidados.');
  if (!values.identificationNumber.trim()) {
    issue('identificationNumber', 'Ingresa tu cédula profesional.');
  } else if (!/^\d{7,8}$/.test(values.identificationNumber)) {
    issue('identificationNumber', `La cédula debe tener entre ${LICENSE_MIN_LENGTH} y ${LICENSE_MAX_LENGTH} dígitos.`);
  }
  if (!values.rfc.trim()) {
    issue('rfc', 'Ingresa tu RFC.');
  } else if (!/^[a-zA-Z0-9]{12,13}$/.test(values.rfc)) {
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

function mapAuthError(error: unknown, isSignup: boolean): { message: string; field?: AuthField } {
  const raw = error instanceof Error ? error.message : 'No se pudo completar la solicitud.';
  const normalized = raw.toLowerCase();
  if (/network request failed|failed to fetch|network error|err_network|econnaborted|sin conexión|no se pudo conectar|timeout|timed out|tardó demasiado/.test(normalized)) {
    return { message: 'Sin conexión. Revisa tu internet e inténtalo de nuevo.' };
  }
  if (/internal server|server error|error interno|status.?500|\b500\b/.test(normalized)) {
    return { message: 'Algo salió mal de nuestra parte. Inténtalo más tarde.' };
  }
  if (isSignup && /already registered|already exists|already taken|duplicate|correo.*(registrado|existe|ocupado)|email.*(registered|exists|taken)/.test(normalized)) {
    return { message: 'Este correo ya está registrado. Inicia sesión o usa otro correo.', field: 'email' };
  }
  if (!isSignup && /invalid credentials|invalid.*(email|password)|email or password|incorrect.*(password|contrase)|credenciales|unauthorized|no autorizado/.test(normalized)) {
    return { message: 'Correo o contraseña incorrectos.' };
  }
  if (/validation|validación|invalid|inválid|400|422/.test(normalized)) {
    const field = /email|correo/.test(normalized)
      ? 'email'
      : /phone|teléfono|telefono/.test(normalized)
        ? 'phone'
        : /password|contraseña/.test(normalized)
          ? 'password'
          : /name|nombre/.test(normalized)
            ? 'name'
            : undefined;
    if (field) return { message: `Revisa el campo ${field === 'email' ? 'de correo electrónico' : field === 'phone' ? 'de teléfono' : field === 'password' ? 'de contraseña' : 'de nombre'} e inténtalo de nuevo.`, field };
    if (/\b(400|422)\b/.test(normalized) || /validation|validación/.test(normalized)) {
      return { message: 'Revisa los datos ingresados e inténtalo de nuevo.' };
    }
  }
  return { message: raw || 'No se pudo completar la solicitud.' };
}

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
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const inputRefs = useRef<Partial<Record<AuthField, ComponentRef<typeof NativeTextInput> | null>>>({});
  const formPanelOffset = useRef(0);
  const fieldOffsets = useRef<Partial<Record<AuthField, number>>>({});
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [nameError, setNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [professionalTitleError, setProfessionalTitleError] = useState('');
  const [serviceLocationError, setServiceLocationError] = useState('');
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
  const [recoveryError, setRecoveryError] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [touchedFields, setTouchedFields] = useState<Set<AuthField>>(new Set());
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const isSignup = mode === 'signup';
  const isCaregiverSignup = isSignup && role === 'caregiver';

  const getAuthValues = (overrides: Partial<AuthValues> = {}): AuthValues => ({
    isSignup,
    isCaregiverSignup,
    name,
    email,
    phone,
    password,
    confirmPassword,
    professionalTitle,
    serviceLocation,
    identificationNumber,
    rfc,
    ...overrides,
  });

  const setFieldError = (field: AuthField, message: string) => {
    switch (field) {
      case 'name': setNameError(message); break;
      case 'email': setEmailError(message); break;
      case 'phone': setPhoneError(message); break;
      case 'password': setPasswordError(message); break;
      case 'confirmPassword': setConfirmPasswordError(message); break;
      case 'professionalTitle': setProfessionalTitleError(message); break;
      case 'serviceLocation': setServiceLocationError(message); break;
      case 'identificationNumber': setIdentificationNumberError(message); break;
      case 'rfc': setRfcError(message); break;
    }
  };

  const validateField = (field: AuthField, overrides: Partial<AuthValues> = {}) => {
    const result = authFormSchema.safeParse(getAuthValues(overrides));
    const message = result.success
      ? ''
      : result.error.issues.find((issue) => issue.path[0] === field)?.message ?? '';
    setFieldError(field, message);
    return message;
  };

  const fieldOrder: AuthField[] = isSignup
    ? ['name', 'email', 'phone', 'password', 'confirmPassword', ...(isCaregiverSignup
      ? ['professionalTitle', 'serviceLocation', 'identificationNumber', 'rfc'] as AuthField[]
      : [])]
    : ['email', 'password'];

  const focusNext = (field: AuthField) => {
    const nextIndex = fieldOrder.indexOf(field) + 1;
    const nextField = fieldOrder[nextIndex];
    if (nextField) inputRefs.current[nextField]?.focus();
    else void submit();
  };
  const getReturnKeyType = (field: AuthField) =>
    fieldOrder[fieldOrder.length - 1] === field ? 'done' as const : 'next' as const;

  const setAuthField = (field: AuthField, input: string) => {
    setError('');
    let value = input;
    if (field === 'name') {
      value = input.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]/g, '');
      setName(value);
      if (value !== input) setNameError('El nombre solo puede incluir letras y espacios.');
    } else if (field === 'email') {
      setEmail(value);
    } else if (field === 'phone') {
      value = input.replace(/\D/g, '').slice(0, PHONE_MAX_LENGTH);
      setPhone(value);
    } else if (field === 'password') {
      setPassword(value);
    } else if (field === 'confirmPassword') {
      setConfirmPassword(value);
    } else if (field === 'professionalTitle') {
      setProfessionalTitle(value);
    } else if (field === 'serviceLocation') {
      setServiceLocation(value);
      setServiceCoordinates(undefined);
    } else if (field === 'identificationNumber') {
      value = input.replace(/\D/g, '').slice(0, LICENSE_MAX_LENGTH);
      setIdentificationNumber(value);
    } else {
      value = input.replace(/[^a-zA-Z0-9]/g, '').slice(0, RFC_MAX_LENGTH).toUpperCase();
      setRfc(value);
    }
    if (touchedFields.has(field) || hasSubmitted) validateField(field, { [field]: value });
    if (field === 'password' && (touchedFields.has('confirmPassword') || hasSubmitted)) {
      validateField('confirmPassword', { password: value });
    }
  };

  const handleFieldBlur = (field: AuthField) => {
    setTouchedFields((current) => new Set(current).add(field));
    validateField(field);
  };

  const handlePasswordRecovery = async () => {
    const correo = email.trim().toLowerCase();
    if (!correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      setEmailError(!correo ? 'Ingresa tu correo electrónico.' : 'El correo no tiene un formato válido (ej. nombre@correo.com).');
      return;
    }
    setEmailError('');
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
      setError(mapAuthError(e, false).message);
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
    if (loading) return;
    setHasSubmitted(true);
    setError('');
    setNameError('');
    setEmailError('');
    setPhoneError('');
    setPasswordError('');
    setConfirmPasswordError('');
    setProfessionalTitleError('');
    setServiceLocationError('');
    setIdentificationNumberError('');
    setRfcError('');
    const validation = authFormSchema.safeParse(getAuthValues());
    if (!validation.success) {
      let formError = '';
      validation.error.issues.forEach(({ path, message }) => {
        const field = path[0] as AuthField;
        if (fieldOrder.includes(field)) {
          setFieldError(field, message);
        } else {
          formError ||= message;
        }
      });
      if (formError) setError(formError);
      const invalid = new Set(validation.error.issues.map(({ path }) => path[0]));
      const firstInvalid = fieldOrder.find((field) => invalid.has(field));
      if (firstInvalid) {
        setTimeout(() => {
          const fieldY = formPanelOffset.current + (fieldOffsets.current[firstInvalid] ?? 0);
          scrollRef.current?.scrollTo({ y: Math.max(fieldY - 28, 0), animated: true });
          setTimeout(() => inputRefs.current[firstInvalid]?.focus(), 240);
        }, 0);
      }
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
      const mappedError = mapAuthError(e, isSignup);
      if (mappedError.field) {
        setFieldError(mappedError.field, mappedError.message);
        setTimeout(() => inputRefs.current[mappedError.field as AuthField]?.focus(), 0);
      } else {
        setError(mappedError.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const changeMode = () => {
    setError('');
    setRecoveryMessage('');
    setNameError('');
    setEmailError('');
    setPhoneError('');
    setPasswordError('');
    setConfirmPasswordError('');
    setProfessionalTitleError('');
    setServiceLocationError('');
    setIdentificationNumberError('');
    setRfcError('');
    setTouchedFields(new Set());
    setHasSubmitted(false);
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
          <ArrowLeft color={authColors.ink} size={20} />
        </Pressable>
        <ScrollView
          ref={scrollRef}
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
            ]} onLayout={(event) => { formPanelOffset.current = event.nativeEvent.layout.y; }}>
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
                      icon={UserRound}
                      label="Familia"
                      onPress={() => setRole('family')}
                    />
                    <RoleOption
                      active={role === 'caregiver'}
                      description="Quiero ofrecer mis servicios"
                      icon={BriefcaseBusiness}
                      label="Cuidador"
                      onPress={() => setRole('caregiver')}
                    />
                  </View>
                  <Text style={styles.sectionTitle}>Cuenta</Text>
                  <AppInput
                    autoComplete="name"
                    autoCapitalize="words"
                    icon={UserRound}
                    error={nameError}
                    inputRef={(instance) => { inputRefs.current.name = instance; }}
                    label="Nombre completo"
                    maxLength={100}
                    onBlur={() => handleFieldBlur('name')}
                    value={name}
                    onChangeText={(value) => setAuthField('name', value)}
                    onFieldLayout={(event) => { fieldOffsets.current.name = event.nativeEvent.layout.y; }}
                    onSubmitEditing={() => focusNext('name')}
                    placeholder="Tu nombre"
                    returnKeyType={getReturnKeyType('name')}
                    textContentType="name"
                    valid={touchedFields.has('name') && !nameError && !!name}
                  />
                  <AppInput
                    autoCapitalize="none"
                    autoComplete="email"
                    autoCorrect={false}
                    icon={Mail}
                    keyboardType="email-address"
                    label="Correo electrónico"
                    error={emailError}
                    inputRef={(instance) => { inputRefs.current.email = instance; }}
                    maxLength={EMAIL_MAX_LENGTH}
                    onBlur={() => handleFieldBlur('email')}
                    value={email}
                    onChangeText={(value) => setAuthField('email', value)}
                    onFieldLayout={(event) => { fieldOffsets.current.email = event.nativeEvent.layout.y; }}
                    onSubmitEditing={() => focusNext('email')}
                    placeholder="nombre@correo.com"
                    returnKeyType={getReturnKeyType('email')}
                    textContentType="emailAddress"
                    valid={touchedFields.has('email') && !emailError && !!email}
                  />
                  <AppInput
                    autoComplete="tel"
                    icon={Phone}
                    error={phoneError}
                    keyboardType="phone-pad"
                    label="Teléfono"
                    inputRef={(instance) => { inputRefs.current.phone = instance; }}
                    maxLength={PHONE_MAX_LENGTH}
                    onBlur={() => handleFieldBlur('phone')}
                    value={phone}
                    onChangeText={(value) => setAuthField('phone', value)}
                    onFieldLayout={(event) => { fieldOffsets.current.phone = event.nativeEvent.layout.y; }}
                    onSubmitEditing={() => focusNext('phone')}
                    placeholder="10 dígitos"
                    returnKeyType={getReturnKeyType('phone')}
                    textContentType="telephoneNumber"
                    valid={touchedFields.has('phone') && !phoneError && !!phone}
                  />
                  <PasswordInput
                    autoComplete="new-password"
                    error={passwordError}
                    label="Contraseña"
                    inputRef={(instance) => { inputRefs.current.password = instance; }}
                    maxLength={PASSWORD_MAX_LENGTH}
                    onBlur={() => handleFieldBlur('password')}
                    value={password}
                    onChangeText={(value) => setAuthField('password', value)}
                    onFieldLayout={(event) => { fieldOffsets.current.password = event.nativeEvent.layout.y; }}
                    onSubmitEditing={() => focusNext('password')}
                    placeholder="Mínimo 8 caracteres"
                    returnKeyType={getReturnKeyType('password')}
                    textContentType="newPassword"
                    valid={touchedFields.has('password') && !passwordError && !!password}
                  />
                  <PasswordStrength password={password} />
                  <PasswordInput
                    autoComplete="new-password"
                    error={confirmPasswordError}
                    label="Confirmar contraseña"
                    inputRef={(instance) => { inputRefs.current.confirmPassword = instance; }}
                    maxLength={PASSWORD_MAX_LENGTH}
                    onBlur={() => handleFieldBlur('confirmPassword')}
                    value={confirmPassword}
                    onChangeText={(value) => setAuthField('confirmPassword', value)}
                    onFieldLayout={(event) => { fieldOffsets.current.confirmPassword = event.nativeEvent.layout.y; }}
                    onSubmitEditing={() => focusNext('confirmPassword')}
                    placeholder="Repite tu contraseña"
                    returnKeyType={getReturnKeyType('confirmPassword')}
                    textContentType="newPassword"
                    valid={touchedFields.has('confirmPassword') && !confirmPasswordError && !!confirmPassword}
                  />
                  {isCaregiverSignup && (
                    <>
                      <Text style={styles.sectionTitle}>Perfil Profesional</Text>
                      <AppInput
                        autoCapitalize="words"
                        autoComplete="off"
                        icon={BriefcaseBusiness}
                        error={professionalTitleError}
                        label="Título profesional"
                        inputRef={(instance) => { inputRefs.current.professionalTitle = instance; }}
                        maxLength={100}
                        onBlur={() => handleFieldBlur('professionalTitle')}
                        value={professionalTitle}
                        onChangeText={(value) => setAuthField('professionalTitle', value)}
                        onFieldLayout={(event) => { fieldOffsets.current.professionalTitle = event.nativeEvent.layout.y; }}
                        onSubmitEditing={() => focusNext('professionalTitle')}
                        placeholder="Ej. Cuidadora de personas mayores"
                        returnKeyType={getReturnKeyType('professionalTitle')}
                        valid={touchedFields.has('professionalTitle') && !professionalTitleError && !!professionalTitle}
                      />
                      <AppInput
                        autoCapitalize="words"
                        autoComplete="off"
                        icon={MapPin}
                        error={serviceLocationError}
                        label="Zona donde ofreces cuidados"
                        inputRef={(instance) => { inputRefs.current.serviceLocation = instance; }}
                        maxLength={120}
                        onBlur={() => handleFieldBlur('serviceLocation')}
                        value={serviceLocation}
                        onChangeText={(value) => setAuthField('serviceLocation', value)}
                        onFieldLayout={(event) => { fieldOffsets.current.serviceLocation = event.nativeEvent.layout.y; }}
                        onSubmitEditing={() => focusNext('serviceLocation')}
                        placeholder="Ej. Del Valle, Benito Juárez, CDMX"
                        returnKeyType={getReturnKeyType('serviceLocation')}
                        valid={touchedFields.has('serviceLocation') && !serviceLocationError && !!serviceLocation}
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
                      <AppInput
                        autoComplete="off"
                        icon={IdCard}
                        keyboardType="number-pad"
                        label="Cédula profesional"
                        inputRef={(instance) => { inputRefs.current.identificationNumber = instance; }}
                        maxLength={LICENSE_MAX_LENGTH}
                        onBlur={() => handleFieldBlur('identificationNumber')}
                        value={identificationNumber}
                        onChangeText={(value) => setAuthField('identificationNumber', value)}
                        onFieldLayout={(event) => { fieldOffsets.current.identificationNumber = event.nativeEvent.layout.y; }}
                        onSubmitEditing={() => focusNext('identificationNumber')}
                        placeholder="Número de cédula"
                        error={identificationNumberError}
                        returnKeyType={getReturnKeyType('identificationNumber')}
                        valid={touchedFields.has('identificationNumber') && !identificationNumberError && !!identificationNumber}
                      />
                      <AppInput
                        autoCapitalize="characters"
                        autoComplete="off"
                        error={rfcError}
                        icon={IdCard}
                        label="RFC"
                        inputRef={(instance) => { inputRefs.current.rfc = instance; }}
                        maxLength={RFC_MAX_LENGTH}
                        onBlur={() => handleFieldBlur('rfc')}
                        value={rfc}
                        onChangeText={(value) => setAuthField('rfc', value)}
                        onFieldLayout={(event) => { fieldOffsets.current.rfc = event.nativeEvent.layout.y; }}
                        onSubmitEditing={() => focusNext('rfc')}
                        placeholder="Ej. XAXX010101000"
                        returnKeyType={getReturnKeyType('rfc')}
                        valid={touchedFields.has('rfc') && !rfcError && !!rfc}
                      />
                    </>
                  )}
                </>
              )}
              {!isSignup && (
                <AppInput
                  autoCapitalize="none"
                  autoComplete="email"
                  autoCorrect={false}
                  icon={Mail}
                  inverse
                  keyboardType="email-address"
                  label="Correo electrónico"
                  error={emailError}
                  inputRef={(instance) => { inputRefs.current.email = instance; }}
                  maxLength={EMAIL_MAX_LENGTH}
                  onBlur={() => handleFieldBlur('email')}
                  value={email}
                  onChangeText={(value) => setAuthField('email', value)}
                  onFieldLayout={(event) => { fieldOffsets.current.email = event.nativeEvent.layout.y; }}
                  onSubmitEditing={() => focusNext('email')}
                  placeholder="nombre@correo.com"
                  returnKeyType={getReturnKeyType('email')}
                  textContentType="emailAddress"
                  valid={touchedFields.has('email') && !emailError && !!email}
                />
              )}
              {!isSignup && (
                <PasswordInput
                  autoComplete="current-password"
                  error={passwordError}
                  inverse
                  label="Contraseña"
                  inputRef={(instance) => { inputRefs.current.password = instance; }}
                  maxLength={PASSWORD_MAX_LENGTH}
                  onBlur={() => handleFieldBlur('password')}
                  value={password}
                  onChangeText={(value) => setAuthField('password', value)}
                  onFieldLayout={(event) => { fieldOffsets.current.password = event.nativeEvent.layout.y; }}
                  onSubmitEditing={() => focusNext('password')}
                  placeholder="Mínimo 8 caracteres"
                  returnKeyType="done"
                  textContentType="password"
                  valid={touchedFields.has('password') && !passwordError && !!password}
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
              {!!error && <AuthBanner message={error} />}
              <PrimaryButton
                disabled={loading}
                label={isCaregiverSignup ? 'Continuar con mi perfil' : isSignup ? 'Crear cuenta' : 'Iniciar sesión'}
                loading={loading}
                onPress={submit}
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

function RoleOption({
  active,
  description,
  icon: Icon,
  label,
  onPress,
}: {
  active: boolean;
  description: string;
  icon: LucideIcon;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${label}. ${description}`}
      accessibilityState={{ selected: active }}
      accessibilityHint={active ? 'Seleccionado' : 'Toca para seleccionar este tipo de cuenta'}
      onPress={onPress}
      style={[styles.roleOption, active && styles.activeRoleOption]}
    >
      <Icon color={active ? authColors.primary : authColors.secondary} size={21} strokeWidth={2} />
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
  label: { color: authColors.ink, fontSize: 12, fontWeight: '700', marginBottom: 7 },
  input: { backgroundColor: authColors.surface, borderColor: authColors.neutral, borderRadius: 14, borderWidth: 1, color: authColors.ink, fontSize: 14, height: 52, paddingHorizontal: 15 },
  recoveryLink: { alignSelf: 'flex-end', marginBottom: 14, marginTop: -5, paddingVertical: 3 },
  recoveryMessage: { color: authColors.secondary, fontSize: 11, lineHeight: 16, marginBottom: 12 },
  locationButton: { alignSelf: 'flex-start', backgroundColor: authColors.light, borderRadius: 10, marginBottom: 15, marginTop: -7, paddingHorizontal: 13, paddingVertical: 11 },
  locationButtonText: { color: authColors.primary, fontSize: 11, fontWeight: '700' },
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
