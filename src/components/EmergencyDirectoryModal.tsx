import { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronDown, ChevronUp, MessageCircle, Phone, ShieldAlert, X } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CONTACT_STORAGE_KEY = 'cludify-family-emergency-contact-v1';

type Props = {
  visible: boolean;
  onClose: () => void;
};

const directory = [
  { title: 'Emergencias nacionales y Mérida', number: '911', note: 'Policía, ambulancia, bomberos y protección civil', primary: true },
  { title: 'Denuncia anónima nacional', number: '089', note: 'No sustituye al 911 ante peligro inmediato' },
  { title: 'Atención Ciudadana Mérida', number: '072', note: 'Reportes municipales; confirma vigencia y horario' },
  { title: 'LOCATEL Ciudad de México · WhatsApp', number: '55 5658 1111', note: 'Envía “Hola” al chatbot; no es una línea de emergencia nacional', whatsapp: true },
];

export function EmergencyDirectoryModal({ visible, onClose }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [contactNumber, setContactNumber] = useState('');
  const [savedContact, setSavedContact] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    AsyncStorage.getItem(CONTACT_STORAGE_KEY)
      .then((value) => {
        if (active) {
          setSavedContact(value ?? '');
          setContactNumber(value ?? '');
          setError('');
        }
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'No se pudo leer el contacto guardado.');
      });
    return () => { active = false; };
  }, [visible]);

  const callNumber = async (number: string) => {
    try {
      await Linking.openURL(`tel:${number}`);
    } catch (cause) {
      Alert.alert('No se pudo iniciar la llamada', cause instanceof Error ? cause.message : 'Verifica que el dispositivo pueda realizar llamadas.');
    }
  };

  const contactLocatel = async () => {
    try {
      await Linking.openURL('https://wa.me/525556581111?text=Hola');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo abrir WhatsApp para contactar a LOCATEL.');
    }
  };

  const saveContact = async () => {
    const normalized = contactNumber.trim();
    if (normalized && !/^[+()\d\s.-]{7,24}$/.test(normalized)) {
      setError('Escribe un número de teléfono válido o deja el campo vacío.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (normalized) await AsyncStorage.setItem(CONTACT_STORAGE_KEY, normalized);
      else await AsyncStorage.removeItem(CONTACT_STORAGE_KEY);
      setSavedContact(normalized);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo guardar el contacto en este dispositivo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      animationType="slide"
      onRequestClose={onClose}
      transparent
      visible={visible}
    >
      <View style={styles.backdrop}>
        <SafeAreaView edges={['bottom']} style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerIcon}><ShieldAlert color="#A32D27" size={22} /></View>
            <View style={styles.headerCopy}>
              <Text style={styles.eyebrow}>DIRECTORIO DE EMERGENCIAS</Text>
              <Text style={styles.title}>Ayuda inmediata</Text>
            </View>
            <Pressable accessibilityLabel="Cerrar directorio" accessibilityRole="button" onPress={onClose} style={styles.close}>
              <X color="#334155" size={22} />
            </Pressable>
          </View>

          <View style={styles.warning}>
            <Text style={styles.warningTitle}>¿Hay riesgo vital o un delito en curso?</Text>
            <Text style={styles.warningText}>Llama al 911 ahora. No esperes respuesta de la aplicación.</Text>
            <Pressable accessibilityRole="button" onPress={() => void callNumber('911')} style={styles.call911}>
              <Phone color="#FFFFFF" size={19} />
              <Text style={styles.call911Text}>Llamar al 911</Text>
            </Pressable>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded }}
            onPress={() => setExpanded((value) => !value)}
            style={styles.directoryToggle}
          >
            <Text style={styles.directoryTitle}>Otros números y orientación</Text>
            {expanded ? <ChevronUp color="#334155" size={20} /> : <ChevronDown color="#334155" size={20} />}
          </Pressable>

          {expanded && (
            <ScrollView style={styles.directoryList} contentContainerStyle={styles.directoryContent}>
              {directory.map((item) => (
                <View key={item.number} style={styles.numberRow}>
                  <View style={styles.numberCopy}>
                    <Text style={styles.numberTitle}>{item.title}</Text>
                    <Text style={styles.numberNote}>{item.note}</Text>
                  </View>
                  <Pressable
                    accessibilityLabel={item.whatsapp ? `Abrir WhatsApp de ${item.title}` : `Llamar al ${item.number}, ${item.title}`}
                    accessibilityRole="button"
                    onPress={() => void (item.whatsapp ? contactLocatel() : callNumber(item.number))}
                    style={styles.numberAction}
                  >
                    <Text style={[styles.number, item.primary && styles.numberPrimary]}>{item.number}</Text>
                    {item.whatsapp ? <MessageCircle color="#1557B0" size={17} /> : <Phone color="#1557B0" size={17} />}
                  </Pressable>
                </View>
              ))}
              <View style={styles.numberRow}>
                <View style={styles.numberCopy}>
                  <Text style={styles.numberTitle}>Cruz Roja Mexicana</Text>
                  <Text style={styles.numberNote}>Emergencias: 911. Consulta el teléfono local en el directorio oficial por estado.</Text>
                </View>
                <Pressable accessibilityRole="button" onPress={() => void Linking.openURL('https://cruzrojamexicana.org.mx/quienes-somos/delegaciones').catch(() => setError('No se pudo abrir el directorio de Cruz Roja.'))} style={styles.numberAction}>
                  <Text style={styles.linkText}>Sitio</Text>
                </Pressable>
              </View>
            </ScrollView>
          )}

          <View style={styles.contactSection}>
            <Text style={styles.contactTitle}>Contacto familiar de emergencia</Text>
            <Text style={styles.contactNote}>Se guarda solo en este dispositivo; no se comparte con Cludify ni con cuidadores.</Text>
            <View style={styles.contactInputRow}>
              <TextInput
                accessibilityLabel="Teléfono de contacto familiar de emergencia"
                keyboardType="phone-pad"
                onChangeText={setContactNumber}
                placeholder="Ej. 999 123 4567"
                placeholderTextColor="#718096"
                style={styles.input}
                value={contactNumber}
              />
              <Pressable accessibilityRole="button" disabled={saving} onPress={() => void saveContact()} style={styles.saveButton}>
                <Text style={styles.saveText}>{saving ? 'Guardando' : 'Guardar'}</Text>
              </Pressable>
            </View>
            {!!savedContact && (
              <Pressable accessibilityRole="button" onPress={() => void callNumber(savedContact)} style={styles.savedContact}>
                <Phone color="#1557B0" size={16} />
                <Text style={styles.savedContactText}>Llamar a {savedContact}</Text>
              </Pressable>
            )}
            {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
          </View>
          {Platform.OS === 'web' && <Text style={styles.webNote}>La marcación requiere un dispositivo o aplicación compatible con llamadas.</Text>}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(11, 24, 43, 0.56)', flex: 1, justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '92%', paddingHorizontal: 22, paddingTop: 16 },
  header: { alignItems: 'center', flexDirection: 'row', marginBottom: 18 },
  headerIcon: { alignItems: 'center', backgroundColor: '#FFF0ED', borderRadius: 13, height: 44, justifyContent: 'center', width: 44 },
  headerCopy: { flex: 1, marginLeft: 12 },
  eyebrow: { color: '#66758A', fontSize: 10, fontWeight: '700', letterSpacing: 0.8 },
  title: { color: '#142C4B', fontSize: 22, fontWeight: '700', marginTop: 3 },
  close: { alignItems: 'center', height: 44, justifyContent: 'center', width: 44 },
  warning: { backgroundColor: '#FFF2EF', borderColor: '#F3C9C4', borderRadius: 16, borderWidth: 1, padding: 16 },
  warningTitle: { color: '#76251F', fontSize: 16, fontWeight: '700' },
  warningText: { color: '#633B38', fontSize: 14, lineHeight: 20, marginTop: 5 },
  call911: { alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#A32D27', borderRadius: 12, flexDirection: 'row', gap: 9, marginTop: 13, minHeight: 48, paddingHorizontal: 17 },
  call911Text: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  directoryToggle: { alignItems: 'center', borderBottomColor: '#E4EAF1', borderBottomWidth: 1, flexDirection: 'row', justifyContent: 'space-between', minHeight: 56 },
  directoryTitle: { color: '#142C4B', fontSize: 15, fontWeight: '700' },
  directoryList: { maxHeight: 230 },
  directoryContent: { paddingBottom: 4 },
  numberRow: { alignItems: 'center', borderBottomColor: '#EDF1F5', borderBottomWidth: 1, flexDirection: 'row', justifyContent: 'space-between', minHeight: 65, paddingVertical: 9 },
  numberCopy: { flex: 1, paddingRight: 12 },
  numberTitle: { color: '#23364E', fontSize: 14, fontWeight: '600' },
  numberNote: { color: '#617187', fontSize: 12, lineHeight: 17, marginTop: 3 },
  numberAction: { alignItems: 'center', flexDirection: 'row', gap: 6, minHeight: 44, paddingLeft: 8 },
  number: { color: '#1557B0', fontSize: 15, fontWeight: '700' },
  numberPrimary: { color: '#A32D27' },
  linkText: { color: '#1557B0', fontSize: 13, fontWeight: '700' },
  contactSection: { paddingBottom: 16, paddingTop: 16 },
  contactTitle: { color: '#142C4B', fontSize: 15, fontWeight: '700' },
  contactNote: { color: '#617187', fontSize: 12, lineHeight: 17, marginTop: 4 },
  contactInputRow: { flexDirection: 'row', gap: 9, marginTop: 10 },
  input: { backgroundColor: '#F7F9FC', borderColor: '#D5DEEB', borderRadius: 11, borderWidth: 1, color: '#142C4B', flex: 1, fontSize: 15, minHeight: 46, paddingHorizontal: 12 },
  saveButton: { alignItems: 'center', backgroundColor: '#1557B0', borderRadius: 11, justifyContent: 'center', minHeight: 46, paddingHorizontal: 14 },
  saveText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  savedContact: { alignItems: 'center', flexDirection: 'row', gap: 7, marginTop: 10, minHeight: 32 },
  savedContactText: { color: '#1557B0', fontSize: 14, fontWeight: '600' },
  error: { color: '#A32D27', fontSize: 13, marginTop: 8 },
  webNote: { color: '#617187', fontSize: 12, paddingBottom: 12 },
});
