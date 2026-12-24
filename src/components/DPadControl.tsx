import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PointerButton } from '../types/webos';
import { colors } from '../theme/colors';

interface DPadControlProps {
  onPress: (button: PointerButton) => void;
}

export const DPadControl: React.FC<DPadControlProps> = ({ onPress }) => {
  return (
    <View style={styles.outerRing}>
      <Pressable
        accessibilityLabel="Up"
        style={({ pressed }) => [styles.dirButton, styles.topBtn, pressed && styles.pressed]}
        onPress={() => onPress('UP')}
      >
        <Ionicons name="chevron-up" size={28} color={colors.textPrimary} />
      </Pressable>

      <Pressable
        accessibilityLabel="Down"
        style={({ pressed }) => [styles.dirButton, styles.bottomBtn, pressed && styles.pressed]}
        onPress={() => onPress('DOWN')}
      >
        <Ionicons name="chevron-down" size={28} color={colors.textPrimary} />
      </Pressable>

      <Pressable
        accessibilityLabel="Left"
        style={({ pressed }) => [styles.dirButton, styles.leftBtn, pressed && styles.pressed]}
        onPress={() => onPress('LEFT')}
      >
        <Ionicons name="chevron-back" size={28} color={colors.textPrimary} />
      </Pressable>

      <Pressable
        accessibilityLabel="Right"
        style={({ pressed }) => [styles.dirButton, styles.rightBtn, pressed && styles.pressed]}
        onPress={() => onPress('RIGHT')}
      >
        <Ionicons name="chevron-forward" size={28} color={colors.textPrimary} />
      </Pressable>

      <Pressable
        accessibilityLabel="OK"
        style={({ pressed }) => [styles.okButton, pressed && styles.okPressed]}
        onPress={() => onPress('ENTER')}
      >
        <Text style={styles.okText}>OK</Text>
      </Pressable>
    </View>
  );
};

const SIZE = 216;
const OK_SIZE = 78;

const styles = StyleSheet.create({
  outerRing: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  dirButton: {
    position: 'absolute',
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBtn: { top: 6 },
  bottomBtn: { bottom: 6 },
  leftBtn: { left: 6 },
  rightBtn: { right: 6 },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
  okButton: {
    width: OK_SIZE,
    height: OK_SIZE,
    borderRadius: OK_SIZE / 2,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1.5,
    borderColor: colors.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  okPressed: {
    backgroundColor: colors.accent,
  },
  okText: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 1,
  },
});
