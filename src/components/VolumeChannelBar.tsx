import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../theme/colors';

interface VolumeChannelBarProps {
  volume: number;
  muted: boolean;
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
      {/* Sculpted Volume Rocker */}
      <View style={styles.rocker}>
        <Pressable
          accessibilityLabel="Volume Up"
          style={({ pressed }) => [styles.rockerBtn, pressed && styles.pressed]}
          onPress={onVolumeUp}
        >
          <Ionicons name="add" size={24} color={colors.textPrimary} />
        </Pressable>
        <View style={styles.rockerCenter}>
          <Text style={styles.rockerValue}>{muted ? 'MUTE' : volume}</Text>
          <Text style={styles.rockerLabel}>VOL</Text>
        </View>
        <Pressable
          accessibilityLabel="Volume Down"
          style={({ pressed }) => [styles.rockerBtn, pressed && styles.pressed]}
          onPress={onVolumeDown}
        >
          <Ionicons name="remove" size={24} color={colors.textPrimary} />
        </Pressable>
      </View>

      {/* Center Minimal Icon Stack */}
      <View style={styles.centerColumn}>
        <Pressable
          accessibilityLabel="Mute"
          style={({ pressed }) => [
            styles.circleBtn,
            muted && styles.circleBtnActive,
            pressed && styles.pressed,
          ]}
          onPress={onToggleMute}
        >
          <Ionicons
            name={muted ? 'volume-mute' : 'volume-high-outline'}
            size={21}
            color={muted ? colors.accent : colors.textPrimary}
          />
        </Pressable>

        <Pressable
          accessibilityLabel="Keyboard"
          style={({ pressed }) => [styles.circleBtn, pressed && styles.pressed]}
          onPress={onOpenKeyboard}
        >
          <Ionicons name="keypad-outline" size={20} color={colors.textPrimary} />
        </Pressable>

        <Pressable
          accessibilityLabel="Number Pad"
          style={({ pressed }) => [styles.circleBtn, pressed && styles.pressed]}
          onPress={onOpenNumpad}
        >
          <Text style={styles.numBadge}>123</Text>
        </Pressable>
      </View>

      {/* Sculpted Channel Rocker */}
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
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: spacing.xs,
  },
  rocker: {
    width: 78,
    height: 176,
    backgroundColor: colors.surface,
    borderRadius: 39,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  rockerBtn: {
    width: 62,
    height: 54,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rockerCenter: {
    alignItems: 'center',
  },
  rockerValue: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  rockerLabel: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  centerColumn: {
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 176,
  },
  circleBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleBtnActive: {
    borderColor: colors.accentBorder,
    backgroundColor: colors.accentSoft,
  },
  numBadge: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
});
