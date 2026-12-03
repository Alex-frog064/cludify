import { Pressable, Text, View, StyleSheet } from 'react-native';
import { CalendarDays, House, MessageCircle, Search, UserRound } from 'lucide-react-native';
import { secondaryColors as colors, createThemedStyles } from '../theme';
import { AccountRole } from '../types';
import { useLanguage } from '../context/AppSettingsContext';

export type FamilyTabKey = 'care' | 'messages' | 'account';
export type CaregiverTabKey = 'notifications' | 'messages' | 'clients' | 'profile';
export type TabKey = 'explore' | FamilyTabKey | CaregiverTabKey;

type TabIcon = typeof House;

const familyTabs: { key: TabKey; label: string; icon: TabIcon }[] = [
  { key: 'explore', label: 'Inicio', icon: House },
  { key: 'care', label: 'Buscar', icon: Search },
  { key: 'messages', label: 'Chats', icon: MessageCircle },
  { key: 'account', label: 'Perfil', icon: UserRound },
];

const caregiverTabs: { key: TabKey; label: string; icon: TabIcon }[] = [
  { key: 'notifications', label: 'Panel', icon: House },
  { key: 'clients', label: 'Solicitudes', icon: CalendarDays },
  { key: 'messages', label: 'Mensajes', icon: MessageCircle },
  { key: 'profile', label: 'Perfil', icon: UserRound },
];

type Props = {
  role?: AccountRole;
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
};

export function BottomTabBar({ role = 'family', activeTab, onSelectTab }: Props) {
  const tabs = role === 'caregiver' ? caregiverTabs : familyTabs;

  return (
    <View style={styles.bar}>
      {tabs.map((tab) => {
        const selected = activeTab === tab.key;
        return (
          <TabButton
            key={tab.key}
            onPress={() => onSelectTab(tab.key)}
            selected={selected}
            tab={tab}
          />
        );
      })}
    </View>
  );
}

type Tab = { key: TabKey; label: string; icon: TabIcon };

function TabButton({ onPress, selected, tab }: { onPress: () => void; selected: boolean; tab: Tab }) {
  const { t } = useLanguage();
  const Icon = tab.icon;
  const translatedLabel = t(tab.label);

  return (
    <View style={styles.tabShell}>
      <Pressable
        accessibilityLabel={translatedLabel}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={onPress}
        style={styles.tab}
      >
        <View style={[styles.tabContent, selected && styles.activeTabContent]}>
          <Icon color={selected ? colors.white : colors.muted} size={21} strokeWidth={2} />
          {selected && (
            <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.label}>
              {translatedLabel}
            </Text>
          )}
        </View>
      </Pressable>
    </View>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  bar: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 30,
    borderWidth: 1,
    elevation: 8,
    flexDirection: 'row',
    height: 74,
    marginBottom: 4,
    marginHorizontal: 12,
    padding: 6,
    shadowColor: colors.ink,
    shadowOffset: { height: 5, width: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
  },
  tabShell: { alignItems: 'stretch', flex: 1, minWidth: 0 },
  tab: { alignItems: 'center', flex: 1, justifyContent: 'center', minWidth: 0, width: '100%' },
  tabContent: {
    alignItems: 'center',
    borderRadius: 22,
    flex: 1,
    justifyContent: 'center',
    minWidth: 0,
    paddingHorizontal: 2,
    width: '100%',
  },
  activeTabContent: { backgroundColor: colors.teal },
  label: { color: colors.white, fontSize: 10, fontWeight: '700', marginTop: 2, textAlign: 'center' },
}));
