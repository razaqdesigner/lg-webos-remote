import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRemote } from '../context/RemoteContext';
import { colors, radius, spacing } from '../theme/colors';

export const AppsScreen: React.FC = () => {
  const { apps, tvState, launchApp, refreshAppsAndInputs } = useRemote();
  const [query, setQuery] = useState('');

  const filteredApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return apps;
    return apps.filter(
      (a) => a.title.toLowerCase().includes(q) || a.id.toLowerCase().includes(q)
    );
  }, [apps, query]);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>TV Apps</Text>
          <Text style={styles.subtitle}>Tap any app to launch it on your LG TV</Text>
        </View>
        <Pressable
          style={({ pressed }) => [styles.refreshBtn, pressed && styles.pressed]}
          onPress={() => void refreshAppsAndInputs()}
        >
          <Ionicons name="refresh" size={18} color={colors.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={17} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search installed apps..."
          placeholderTextColor={colors.textMuted}
          value={query}
          onChangeText={setQuery}
        />
        {query.length > 0 && (
          <Pressable onPress={() => setQuery('')}>
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>

      <View style={styles.grid}>
        {filteredApps.map((app) => {
          const isActive = tvState.activeAppId === app.id;
          const badgeColor = app.iconColor ?? colors.accent;
          const initials = app.title
            .split(' ')
            .slice(0, 2)
            .map((w) => w[0]?.toUpperCase() ?? '')
            .join('');

          return (
            <Pressable
              key={app.id}
              style={({ pressed }) => [
                styles.card,
                isActive && styles.cardActive,
                pressed && styles.pressed,
              ]}
              onPress={() => launchApp(app)}
            >
              <View style={[styles.appAvatar, { backgroundColor: badgeColor }]}>
                <Text style={styles.avatarText}>{initials || 'TV'}</Text>
              </View>
              <Text style={styles.appName} numberOfLines={1}>
                {app.title}
              </Text>
              <Text style={styles.appCategory} numberOfLines={1}>
                {isActive ? 'Running' : app.category ?? 'webOS App'}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  refreshBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    height: 44,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  card: {
    width: '47.5%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  cardActive: {
    borderColor: colors.accentBorder,
    backgroundColor: colors.accentSoft,
  },
  appAvatar: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
  appName: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  appCategory: {
    color: colors.textMuted,
    fontSize: 12,
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
});
