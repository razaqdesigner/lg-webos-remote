import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRemote } from '../context/RemoteContext';
import { colors, radius, spacing } from '../theme/colors';

interface StatusHeaderProps {
  onOpenDevices: () => void;
}

export const StatusHeader: React.FC<StatusHeaderProps> = ({ onOpenDevices }) => {
  const { activeTV, status, powerOff } = useRemote();

  const dotColor =
    status === 'connected'
      ? colors.success
      : status === 'pairing' || status === 'connecting'
        ? colors.warning
        : colors.textMuted;

  const statusText =
    status === 'connected'
      ? 'Connected'
      : status === 'pairing'
        ? 'Accept on TV'
        : status === 'connecting'
          ? 'Connecting…'
          : 'Tap to connect';

  return (
    <View style={styles.container}>
      <Pressable
        style={({ pressed }) => [styles.tvSelector, pressed && styles.pressed]}
        onPress={onOpenDevices}
      >
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
        <View style={styles.textWrap}>
          <Text style={styles.tvName} numberOfLines={1}>
            {activeTV?.name ?? 'Select LG TV'}
          </Text>
          <Text style={styles.statusText} numberOfLines={1}>
            {statusText}
          </Text>
        </View>
        <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
      </Pressable>

      <Pressable
        accessibilityLabel="Power"
        style={({ pressed }) => [styles.powerBtn, pressed && styles.powerPressed]}
        onPress={powerOff}
      >
        <Ionicons name="power" size={20} color="#fff" />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: colors.bg,
    gap: spacing.md,
  },
  tvSelector: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    gap: spacing.md,
  },
  pressed: {
    backgroundColor: colors.surfaceElevated,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 99,
  },
  textWrap: {
    flex: 1,
  },
  tvName: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  statusText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  powerBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.accent,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  powerPressed: {
    opacity: 0.8,
  },
});
