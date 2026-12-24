import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PointerButton } from '../types/webos';
import { colors, radius, spacing } from '../theme/colors';

interface MediaControlsProps {
  onRewind: () => void;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  onFastForward: () => void;
  onColorButton: (button: Extract<PointerButton, 'RED' | 'GREEN' | 'YELLOW' | 'BLUE'>) => void;
}

export const MediaControls: React.FC<MediaControlsProps> = ({
  onRewind,
  onPlay,
  onPause,
  onStop,
  onFastForward,
  onColorButton,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.mediaRow}>
        <Pressable
          accessibilityLabel="Rewind"
          style={({ pressed }) => [styles.mediaBtn, pressed && styles.pressed]}
          onPress={onRewind}
        >
          <Ionicons name="play-back" size={18} color={colors.textPrimary} />
        </Pressable>
        <Pressable
          accessibilityLabel="Play"
          style={({ pressed }) => [styles.mediaBtn, pressed && styles.pressed]}
          onPress={onPlay}
        >
          <Ionicons name="play" size={18} color={colors.textPrimary} />
        </Pressable>
        <Pressable
          accessibilityLabel="Pause"
          style={({ pressed }) => [styles.mediaBtn, pressed && styles.pressed]}
          onPress={onPause}
        >
          <Ionicons name="pause" size={18} color={colors.textPrimary} />
        </Pressable>
        <Pressable
          accessibilityLabel="Stop"
          style={({ pressed }) => [styles.mediaBtn, pressed && styles.pressed]}
          onPress={onStop}
        >
          <Ionicons name="stop" size={18} color={colors.textPrimary} />
        </Pressable>
        <Pressable
          accessibilityLabel="Fast Forward"
          style={({ pressed }) => [styles.mediaBtn, pressed && styles.pressed]}
          onPress={onFastForward}
        >
          <Ionicons name="play-forward" size={18} color={colors.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.colorRow}>
        {(
          [
            { key: 'RED', color: colors.btnRed },
            { key: 'GREEN', color: colors.btnGreen },
            { key: 'YELLOW', color: colors.btnYellow },
            { key: 'BLUE', color: colors.btnBlue },
          ] as const
        ).map((item) => (
          <Pressable
            key={item.key}
            accessibilityLabel={`${item.key} button`}
            style={({ pressed }) => [styles.colorBtn, pressed && styles.pressed]}
            onPress={() => onColorButton(item.key)}
          >
            <View style={[styles.colorBar, { backgroundColor: item.color }]} />
          </Pressable>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: spacing.sm,
  },
  mediaRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  mediaBtn: {
    flex: 1,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  colorBtn: {
    flex: 1,
    height: 30,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorBar: {
    width: 24,
    height: 5,
    borderRadius: 99,
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
});
