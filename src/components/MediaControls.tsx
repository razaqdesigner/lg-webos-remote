import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../theme/colors';

interface MediaControlsProps {
  onRewind: () => void;
  onPlay: () => void;
  onPause: () => void;
  onFastForward: () => void;
}

export const MediaControls: React.FC<MediaControlsProps> = ({
  onRewind,
  onPlay,
  onPause,
  onFastForward,
}) => {
  return (
    <View style={styles.bar}>
      <Pressable
        accessibilityLabel="Rewind"
        style={({ pressed }) => [styles.btn, pressed && styles.pressed]}
        onPress={onRewind}
      >
        <Ionicons name="play-back" size={18} color={colors.textSecondary} />
      </Pressable>
      <Pressable
        accessibilityLabel="Play"
        style={({ pressed }) => [styles.btn, pressed && styles.pressed]}
        onPress={onPlay}
      >
        <Ionicons name="play" size={18} color={colors.textPrimary} />
      </Pressable>
      <Pressable
        accessibilityLabel="Pause"
        style={({ pressed }) => [styles.btn, pressed && styles.pressed]}
        onPress={onPause}
      >
        <Ionicons name="pause" size={18} color={colors.textPrimary} />
      </Pressable>
      <Pressable
        accessibilityLabel="Fast Forward"
        style={({ pressed }) => [styles.btn, pressed && styles.pressed]}
        onPress={onFastForward}
      >
        <Ionicons name="play-forward" size={18} color={colors.textSecondary} />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 5,
    gap: spacing.xs,
  },
  btn: {
    flex: 1,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
});
