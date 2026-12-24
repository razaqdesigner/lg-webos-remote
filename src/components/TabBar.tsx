import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '../theme/colors';

export type TabKey = 'remote' | 'apps' | 'inputs' | 'devices';

interface TabBarProps {
  activeTab: TabKey;
  onSelect: (tab: TabKey) => void;
}

const TABS: { key: TabKey; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'remote', label: 'Remote', icon: 'game-controller-outline' },
  { key: 'apps', label: 'Apps', icon: 'grid-outline' },
  { key: 'inputs', label: 'Inputs', icon: 'hardware-chip-outline' },
  { key: 'devices', label: 'TVs', icon: 'tv-outline' },
];

export const TabBar: React.FC<TabBarProps> = ({ activeTab, onSelect }) => {
  return (
    <View style={styles.bar}>
      {TABS.map((tab) => {
        const active = tab.key === activeTab;
        return (
          <Pressable
            key={tab.key}
            style={styles.tab}
            onPress={() => onSelect(tab.key)}
          >
            <Ionicons
              name={tab.icon}
              size={22}
              color={active ? colors.accent : colors.textMuted}
            />
            <Text style={[styles.label, active && styles.labelActive]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 4,
  },
  label: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  labelActive: {
    color: colors.accent,
    fontWeight: '700',
  },
});
