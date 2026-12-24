import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRemote } from '../context/RemoteContext';
import { colors, radius, spacing } from '../theme/colors';

interface StatusHeaderProps {
  onOpenDevices: () => void;
}

export const StatusHeader: React.FC<StatusHeaderProps> = ({ onOpenDevices }) => {
  const { activeTV, status, tvState, demoMode, connectActiveTV } = useRemote();

  const statusMeta = (() => {
    switch (status) {
      case 'connected':
        return { label: 'Connected', color: colors.success, bg: colors.successSoft };
      case 'pairing':
        return { label: 'Accept on TV', color: colors.warning, bg: colors.warningSoft };
      case 'connecting':
        return { label: 'Connecting…', color: colors.info, bg: colors.infoSoft };
      case 'demo':
        return { label: 'Demo Mode', color: colors.info, bg: colors.infoSoft };
      case 'error':
        return { label: 'Connection Error', color: colors.accent, bg: colors.accentSoft };
      default:
        return { label: 'Disconnected', color: colors.textMuted, bg: colors.surfaceElevated };
    }
  })();

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Pressable style={styles.tvPill} onPress={onOpenDevices}>
          <View style={[styles.dot, { backgroundColor: statusMeta.color }]} />
          <View style={styles.tvTextWrap}>
            <Text style={styles.tvName} numberOfLines={1}>
              {activeTV?.name ?? 'LG WebOS TV'}
            </Text>
            <Text style={styles.tvIp} numberOfLines={1}>
              {demoMode ? 'Simulated OLED · Ready' : `${activeTV?.ip ?? 'No IP'}:${activeTV?.port ?? 3000}`}
            </Text>
          </View>
          <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
        </Pressable>

        <Pressable
          style={[styles.badge, { backgroundColor: statusMeta.bg }]}
          onPress={
            status === 'disconnected' || status === 'error'
              ? () => connectActiveTV()
              : onOpenDevices
          }
        >
          <Text style={[styles.badgeText, { color: statusMeta.color }]}>{statusMeta.label}</Text>
        </Pressable>
      </View>

      <View style={styles.telemetryRow}>
        <View style={styles.telemetryChip}>
          <Ionicons
            name={tvState.muted ? 'volume-mute' : 'volume-medium'}
            size={13}
            color={tvState.muted ? colors.accent : colors.textSecondary}
          />
          <Text style={styles.telemetryText}>
            {tvState.muted ? 'Muted' : `Vol ${tvState.volume}`}
          </Text>
        </View>
        <View style={styles.telemetryChip}>
          <Ionicons name="tv-outline" size={13} color={colors.textSecondary} />
          <Text style={styles.telemetryText} numberOfLines={1}>
            {tvState.activeAppName}
          </Text>
        </View>
        <View style={[styles.telemetryChip, styles.actionChip]}>
          <Text style={styles.actionText} numberOfLines={1}>
            {tvState.lastAction}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
    backgroundColor: colors.bg,
    gap: spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  tvPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    gap: spacing.sm,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 99,
  },
  tvTextWrap: {
    flex: 1,
  },
  tvName: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  tvIp: {
    color: colors.textMuted,
    fontSize: 11,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  telemetryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  telemetryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  telemetryText: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  actionChip: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    paddingHorizontal: 4,
  },
  actionText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '500',
  },
});
