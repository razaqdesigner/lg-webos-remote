import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../theme/colors';

interface VolumeChannelBarProps {
  volume: number;
  muted: boolean;
  channelNumber: string;
  onVolumeUp: () => void;
  onVolumeDown: () => void;
  onToggleMute: () => void;
  onChannelUp: () => void;
  onChannelDown: () => void;
  onOpenNumpad: () => void;
  onOpenKeyboard: () => void;
}

export const VolumeChannelBar: React.FC<VolumeChannelBarProps> = ({
  volume,
  muted,
  channelNumber,
  onVolumeUp,
  onVolumeDown,
  onToggleMute,
  onChannelUp,
  onChannelDown,
  onOpenNumpad,
  onOpenKeyboard,
}) => {
  return (
    <View style={styles.row}>
      {/* Volume Rocker */}
      <View style={styles.rocker}>
        <Pressable
          accessibilityLabel="Volume Up"
          style={({ pressed }) => [styles.rockerBtn, pressed && styles.pressed]}
          onPress={onVolumeUp}
        >
          <Ionicons name="add" size={24} color={colors.textPrimary} />
        </Pressable>
        <View style={styles.rockerCenter}>
          <Text style={styles.rockerLabel}>VOL</Text>
          <Text style={styles.rockerValue}>{muted ? '—' : volume}</Text>
        </View>
        <Pressable
          accessibilityLabel="Volume Down"
          style={({ pressed }) => [styles.rockerBtn, pressed && styles.pressed]}
          onPress={onVolumeDown}
        >
          <Ionicons name="remove" size={24} color={colors.textPrimary} />
        </Pressable>
      </View>

      {/* Center Utility Column */}
      <View style={styles.centerColumn}>
        <Pressable
          accessibilityLabel="Mute"
          style={({ pressed }) => [
            styles.utilBtn,
            muted && styles.utilBtnActive,
            pressed && styles.pressed,
          ]}
          onPress={onToggleMute}
        >
          <Ionicons
            name={muted ? 'volume-mute' : 'volume-high-outline'}
            size={20}
            color={muted ? colors.accent : colors.textPrimary}
          />
          <Text style={[styles.utilText, muted && { color: colors.accent }]}>Mute</Text>
        </Pressable>

        <Pressable
          accessibilityLabel="Number Pad"
          style={({ pressed }) => [styles.utilBtn, pressed && styles.pressed]}
          onPress={onOpenNumpad}
        >
          <Ionicons name="keypad-outline" size={20} color={colors.textPrimary} />
          <Text style={styles.utilText}>123</Text>
        </Pressable>

        <Pressable
          accessibilityLabel="TV Keyboard"
          style={({ pressed }) => [styles.utilBtn, pressed && styles.pressed]}
          onPress={onOpenKeyboard}
        >
          <Ionicons name="text-outline" size={20} color={colors.textPrimary} />
          <Text style={styles.utilText}>Type</Text>
        </Pressable>
      </View>

      {/* Channel Rocker */}
      <View style={styles.rocker}>
        <Pressable
          accessibilityLabel="Channel Up"
          style={({ pressed }) => [styles.rockerBtn, pressed && styles.pressed]}
          onPress={onChannelUp}
        >
          <Ionicons name="chevron-up" size={24} color={colors.textPrimary} />
        </Pressable>
        <View style={styles.rockerCenter}>
          <Text style={styles.rockerLabel}>CH</Text>
          <Text style={styles.rockerValue}>{channelNumber}</Text>
        </View>
        <Pressable
          accessibilityLabel="Channel Down"
          style={({ pressed }) => [styles.rockerBtn, pressed && styles.pressed]}
          onPress={onChannelDown}
        >
          <Ionicons name="chevron-down" size={24} color={colors.textPrimary} />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-between',
    gap: spacing.md,
    width: '100%',
  },
  rocker: {
    width: 82,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  rockerBtn: {
    width: 68,
    height: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rockerCenter: {
    alignItems: 'center',
    paddingVertical: 2,
  },
  rockerLabel: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  rockerValue: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  centerColumn: {
    flex: 1,
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  utilBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 46,
  },
  utilBtnActive: {
    borderColor: colors.accentBorder,
    backgroundColor: colors.accentSoft,
  },
  utilText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
});
