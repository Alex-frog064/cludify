import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CONSENT_STORAGE_PREFIX, TERMS_VERSION } from '../legal/termsContent';

export type TermsConsentRecord = {
  accepted: true;
  version: string;
  acceptedAt: string;
  userId: string;
  region: 'MX-YUC';
  termsAccepted: true;
  emergencyAcknowledged: true;
};

function normalizeUserId(userId: string | number | undefined) {
  if (typeof userId === 'number' && Number.isSafeInteger(userId) && userId > 0) return String(userId);
  if (typeof userId === 'string' && userId.trim()) return userId.trim();
  return '';
}

function storageKey(userId: string) {
  return `${CONSENT_STORAGE_PREFIX}:${encodeURIComponent(userId)}`;
}

function isConsentRecord(value: unknown, userId: string): value is TermsConsentRecord {
  if (!value || typeof value !== 'object') return false;
  const record = value as Partial<TermsConsentRecord>;
  return record.accepted === true
    && typeof record.version === 'string'
    && record.userId === userId
    && record.region === 'MX-YUC'
    && record.termsAccepted === true
    && record.emergencyAcknowledged === true
    && typeof record.acceptedAt === 'string'
    && !Number.isNaN(Date.parse(record.acceptedAt));
}

export function useTermsConsent(userId?: string | number) {
  const normalizedUserId = normalizeUserId(userId);
  const [consent, setConsent] = useState<TermsConsentRecord | null>(null);
  const [ready, setReady] = useState(!normalizedUserId);
  const [loadedUserId, setLoadedUserId] = useState('');
  const [error, setError] = useState('');

  const getConsentForUser = useCallback(async (id: string | number) => {
    const keyId = normalizeUserId(id);
    if (!keyId) throw new Error('No se encontró un identificador válido para la cuenta.');
    const stored = await AsyncStorage.getItem(storageKey(keyId));
    if (!stored) {
      setConsent(null);
      setLoadedUserId(keyId);
      setReady(true);
      return null;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(stored) as unknown;
    } catch {
      throw new Error('El registro de consentimiento guardado no tiene un formato válido.');
    }
    const record = isConsentRecord(parsed, keyId) ? parsed : null;
    setConsent(record);
    setLoadedUserId(keyId);
    setReady(true);
    return record;
  }, []);

  const acceptConsent = useCallback(async (id: string | number) => {
    const keyId = normalizeUserId(id);
    if (!keyId) throw new Error('No se encontró un identificador válido para la cuenta.');
    const record: TermsConsentRecord = {
      accepted: true,
      version: TERMS_VERSION,
      acceptedAt: new Date().toISOString(),
      userId: keyId,
      region: 'MX-YUC',
      termsAccepted: true,
      emergencyAcknowledged: true,
    };
    await AsyncStorage.setItem(storageKey(keyId), JSON.stringify(record));
    setConsent(record);
    setLoadedUserId(keyId);
    setReady(true);
    setError('');
    return record;
  }, []);

  const refresh = useCallback(async () => {
    if (!normalizedUserId) {
      setConsent(null);
      setReady(true);
      return null;
    }
    setReady(false);
    try {
      const record = await getConsentForUser(normalizedUserId);
      setError('');
      return record;
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'No se pudo leer el consentimiento guardado.';
      setError(message);
      throw cause;
    } finally {
      setReady(true);
    }
  }, [getConsentForUser, normalizedUserId]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!normalizedUserId) {
        setConsent(null);
        setError('');
        setLoadedUserId('');
        setReady(true);
        return;
      }
      setReady(false);
      try {
        const stored = await AsyncStorage.getItem(storageKey(normalizedUserId));
        if (!active) return;
        if (!stored) {
          setConsent(null);
          setError('');
          return;
        }
        let parsed: unknown;
        try {
          parsed = JSON.parse(stored) as unknown;
        } catch {
          throw new Error('El registro de consentimiento guardado no tiene un formato válido.');
        }
        setConsent(isConsentRecord(parsed, normalizedUserId) ? parsed : null);
        setError('');
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'No se pudo leer el consentimiento guardado.');
      } finally {
        if (active) {
          setLoadedUserId(normalizedUserId);
          setReady(true);
        }
      }
    };
    void load();
    return () => { active = false; };
  }, [normalizedUserId]);

  const currentUserConsent = normalizedUserId && consent?.userId === normalizedUserId ? consent : null;
  const currentUserReady = ready && loadedUserId === normalizedUserId;

  return {
    acceptConsent,
    consent: currentUserConsent,
    error,
    getConsentForUser,
    hasCurrentConsent: currentUserConsent?.version === TERMS_VERSION,
    ready: currentUserReady,
    refresh,
  };
}
