import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRemote } from '../context/RemoteContext';
import { getAppBrandInfo } from '../services/appBranding';
import { WebOSApp } from '../types/webos';
import { colors, radius, spacing } from '../theme/colors';

const AppTile: React.FC<{
  app: WebOSApp;
  isActive: boolean;
  onPress: () => void;
}> = ({ app, isActive, onPress }) => {
  const brand = useMemo(() => getAppBrandInfo(app.id, app.title), [app.id, app.title]);
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        isActive && styles.cardActive,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
    >
      <View style={[styles.appIcon, { backgroundColor: brand.bgColor }]}>
        {brand.logoUrl && !imgFailed ? (
          <Image
            source={{ uri: brand.logoUrl }}
            style={styles.logoImage}
            resizeMode="contain"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <MaterialCommunityIcons
            name={brand.fallbackIcon}
            size={24}
            color={colors.textPrimary}
          />
        )}
      </View>
      <Text style={styles.appName} numberOfLines={1}>
        {app.title}
      </Text>
    </Pressable>
  );
};

export const AppsScreen: React.FC = () => {
  const { apps, tvState, launchApp } = useRemote();
  const [query, setQuery] = useState('');

  const filteredApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return apps;
    return apps.filter((a) => a.title.toLowerCase().includes(q));
  }, [apps, query]);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Apps</Text>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={16} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search apps"
          placeholderTextColor={colors.textMuted}
          value={query}
          onChangeText={setQuery}
        />
        {query.length > 0 && (
          <Pressable onPress={() => setQuery('')}>
            <Ionicons name="close-circle" size={17} color={colors.textMuted} />
          </Pressable>
        )}
      </View>

      <View style={styles.grid}>
        {filteredApps.map((app) => (
          <AppTile
            key={app.id}
            app={app}
            isActive={tvState.activeAppId === app.id}
            onPress={() => launchApp(app)}
          />
        ))}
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
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: spacing.lg,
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
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.lg,
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  cardActive: {
    borderColor: colors.accentBorder,
    backgroundColor: colors.accentSoft,
  },
  appIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImage: {
    width: 30,
    height: 30,
    borderRadius: 6,
  },
  appName: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
});
