import React, { useMemo, useRef } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../theme/colors';

interface TrackpadControlProps {
  onMove: (dx: number, dy: number) => void;
  onClick: () => void;
  onScroll: (dx: number, dy: number) => void;
}

export const TrackpadControl: React.FC<TrackpadControlProps> = ({
  onMove,
  onClick,
  onScroll,
}) => {
  const lastPosRef = useRef({ x: 0, y: 0 });
  const movedDistRef = useRef(0);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          lastPosRef.current = { x: 0, y: 0 };
          movedDistRef.current = 0;
        },
        onPanResponderMove: (_evt, gesture) => {
          const dx = (gesture.dx - lastPosRef.current.x) * 1.8;
          const dy = (gesture.dy - lastPosRef.current.y) * 1.8;
          lastPosRef.current = { x: gesture.dx, y: gesture.dy };
          movedDistRef.current += Math.abs(dx) + Math.abs(dy);
          if (Math.abs(dx) >= 1 || Math.abs(dy) >= 1) {
            onMove(dx, dy);
          }
        },
        onPanResponderRelease: () => {
          if (movedDistRef.current < 10) {
            onClick();
          }
        },
      }),
    [onClick, onMove]
  );

  return (
    <View style={styles.wrapper}>
      <View style={styles.pad} {...panResponder.panHandlers}>
        <Ionicons name="finger-print-outline" size={30} color={colors.textMuted} />
        <Text style={styles.title}>Magic Trackpad</Text>
        <Text style={styles.subtitle}>Drag to move cursor · Tap to click</Text>
      </View>

      <View style={styles.scrollStrip}>
        <Pressable
          style={({ pressed }) => [styles.scrollBtn, pressed && styles.pressed]}
          onPress={() => onScroll(0, -120)}
        >
          <Ionicons name="chevron-up" size={20} color={colors.textSecondary} />
        </Pressable>
        <Text style={styles.scrollLabel}>WHEEL</Text>
        <Pressable
          style={({ pressed }) => [styles.scrollBtn, pressed && styles.pressed]}
          onPress={() => onScroll(0, 120)}
        >
          <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    width: '100%',
    height: 216,
    gap: spacing.sm,
  },
  pad: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 12,
  },
  scrollStrip: {
    width: 52,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  scrollBtn: {
    width: 38,
    height: 54,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
  scrollLabel: {
    color: colors.textMuted,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
  },
});
