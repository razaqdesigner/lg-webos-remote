import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PointerButton } from '../types/webos';
import { colors, radius, spacing } from '../theme/colors';

interface NumpadModalProps {
  visible: boolean;
  onClose: () => void;
  onPressKey: (key: PointerButton) => void;
}

const ROWS: { label: string; key: PointerButton }[][] = [
  [
    { label: '1', key: '1' },
    { label: '2', key: '2' },
    { label: '3', key: '3' },
  ],
  [
    { label: '4', key: '4' },
    { label: '5', key: '5' },
    { label: '6', key: '6' },
  ],
  [
    { label: '7', key: '7' },
    { label: '8', key: '8' },
    { label: '9', key: '9' },
  ],
  [
    { label: 'LIST', key: 'LIST' },
    { label: '0', key: '0' },
    { label: '—', key: 'DASH' },
  ],
];

export const NumpadModal: React.FC<NumpadModalProps> = ({ visible, onClose, onPressKey }) => {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.header}>
            <Text style={styles.title}>Number Pad</Text>
            <Pressable style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={20} color={colors.textPrimary} />
            </Pressable>
          </View>

          <View style={styles.grid}>
            {ROWS.map((row, rIdx) => (
              <View key={rIdx} style={styles.row}>
                {row.map((item) => (
                  <Pressable
                    key={item.key}
                    style={({ pressed }) => [styles.numBtn, pressed && styles.pressed]}
                    onPress={() => onPressKey(item.key)}
                  >
                    <Text
                      style={[
                        styles.numText,
                        item.label.length > 1 && styles.numTextSmall,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderTopWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    paddingBottom: 34,
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  numBtn: {
    flex: 1,
    height: 58,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
  numText: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '700',
  },
  numTextSmall: {
    fontSize: 13,
    letterSpacing: 1,
    color: colors.textSecondary,
  },
});
