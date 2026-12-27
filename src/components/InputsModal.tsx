import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WebOSInput } from '../types/webos';
import { colors, radius, spacing } from '../theme/colors';

interface InputsModalProps {
  visible: boolean;
  inputs: WebOSInput[];
  activeInputId: string;
  onSelect: (input: WebOSInput) => void;
  onClose: () => void;
}

export const InputsModal: React.FC<InputsModalProps> = ({
  visible,
  inputs,
  activeInputId,
  onSelect,
  onClose,
}) => {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>Input Source</Text>
            <Pressable style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={18} color={colors.textPrimary} />
            </Pressable>
          </View>

          <ScrollView style={styles.listWrap} contentContainerStyle={styles.list}>
            {inputs.map((input) => {
              const isActive = activeInputId === input.id;
              return (
                <Pressable
                  key={input.id}
                  style={({ pressed }) => [
                    styles.row,
                    isActive && styles.rowActive,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => {
                    onSelect(input);
                    onClose();
                  }}
                >
                  <Ionicons
                    name="tv-outline"
                    size={20}
                    color={isActive ? colors.accent : colors.textSecondary}
                  />
                  <Text style={styles.label}>{input.label}</Text>
                  {isActive && <Ionicons name="checkmark" size={18} color={colors.accent} />}
                </Pressable>
              );
            })}
          </ScrollView>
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
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: 34,
    gap: spacing.md,
    maxHeight: '65%',
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 99,
    backgroundColor: colors.border,
    alignSelf: 'center',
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
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listWrap: {
    flexGrow: 0,
  },
  list: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
  },
  rowActive: {
    borderColor: colors.accentBorder,
    backgroundColor: colors.accentSoft,
  },
  label: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
});
