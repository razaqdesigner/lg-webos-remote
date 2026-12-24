import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRemote } from '../context/RemoteContext';
import { colors, radius, spacing } from '../theme/colors';

export const InputsScreen: React.FC = () => {
  const { inputs, tvState, switchInput, refreshAppsAndInputs } = useRemote();

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>External Inputs</Text>
          <Text style={styles.subtitle}>Switch HDMI ports and connected devices</Text>
        </View>
        <Pressable
          style={({ pressed }) => [styles.refreshBtn, pressed && styles.pressed]}
          onPress={() => void refreshAppsAndInputs()}
        >
          <Ionicons name="refresh" size={18} color={colors.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.list}>
        {inputs.map((input) => {
          const isActive = tvState.activeInputId === input.id;
          return (
            <Pressable
              key={input.id}
              style={({ pressed }) => [
                styles.row,
                isActive && styles.rowActive,
                pressed && styles.pressed,
              ]}
              onPress={() => switchInput(input)}
            >
              <View style={[styles.iconWrap, isActive && styles.iconWrapActive]}>
                <Ionicons
                  name="hardware-chip-outline"
                  size={22}
                  color={isActive ? colors.accent : colors.textSecondary}
                />
              </View>
              <View style={styles.info}>
                <Text style={styles.label}>{input.label}</Text>
                <Text style={styles.meta}>
                  {input.id} · {input.connected ? 'Cable detected' : 'No signal'}
                </Text>
              </View>
              <View
                style={[
                  styles.pill,
                  {
                    backgroundColor: isActive
                      ? colors.accentSoft
                      : input.connected
                        ? colors.successSoft
                        : colors.surfaceElevated,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.pillText,
                    {
                      color: isActive
                        ? colors.accent
                        : input.connected
                          ? colors.success
                          : colors.textMuted,
                    },
                  ]}
                >
                  {isActive ? 'Active' : input.connected ? 'Ready' : 'Idle'}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  refreshBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
  },
  rowActive: {
    borderColor: colors.accentBorder,
    backgroundColor: colors.accentSoft,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: colors.bg,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  label: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  meta: {
    color: colors.textMuted,
    fontSize: 12,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
});
