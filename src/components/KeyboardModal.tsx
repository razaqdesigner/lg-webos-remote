import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../theme/colors';

interface KeyboardModalProps {
  visible: boolean;
  onClose: () => void;
  onSendText: (text: string) => void;
  onSearchYouTube: (query: string) => void;
  onSendEnter: () => void;
  onSendBackspace: () => void;
  onSendToast: (message: string) => void;
}

export const KeyboardModal: React.FC<KeyboardModalProps> = ({
  visible,
  onClose,
  onSendText,
  onSearchYouTube,
  onSendEnter,
  onSendBackspace,
  onSendToast,
}) => {
  const [text, setText] = useState('');
  const [toastText, setToastText] = useState('');

  const handleSend = () => {
    if (!text.trim()) return;
    onSendText(text);
    setText('');
  };

  const handleSearchYouTube = () => {
    if (!text.trim()) return;
    onSearchYouTube(text.trim());
    setText('');
    onClose();
  };

  const handleSendToast = () => {
    if (!toastText.trim()) return;
    onSendToast(toastText.trim());
    setToastText('');
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.backdropTap} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>TV Keyboard & Toast</Text>
            <Pressable style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={20} color={colors.textPrimary} />
            </Pressable>
          </View>

          <Text style={styles.label}>Type into active TV search or input box</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder="Type text or YouTube search..."
              placeholderTextColor={colors.textMuted}
              value={text}
              onChangeText={setText}
              returnKeyType="send"
              onSubmitEditing={handleSend}
            />
            <Pressable style={styles.primaryBtn} onPress={handleSend}>
              <Text style={styles.primaryBtnText}>Send</Text>
            </Pressable>
          </View>

          <Pressable style={styles.youtubeBtn} onPress={handleSearchYouTube}>
            <Ionicons name="logo-youtube" size={18} color="#FF0000" />
            <Text style={styles.secondaryBtnText}>Search YouTube Directly</Text>
          </Pressable>
          <Text style={styles.hint}>
            Note: YouTube&apos;s TV app ignores standard TV keyboard text — use Search YouTube
            Directly or Magic Pad to pick letters.
          </Text>

          <View style={styles.quickRow}>
            <Pressable style={styles.secondaryBtn} onPress={onSendBackspace}>
              <Ionicons name="backspace-outline" size={18} color={colors.textPrimary} />
              <Text style={styles.secondaryBtnText}>Backspace</Text>
            </Pressable>
            <Pressable style={styles.secondaryBtn} onPress={onSendEnter}>
              <Ionicons name="return-down-back-outline" size={18} color={colors.textPrimary} />
              <Text style={styles.secondaryBtnText}>Enter / Search</Text>
            </Pressable>
          </View>

          <View style={styles.divider} />

          <Text style={styles.label}>Show a notification banner on TV screen</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder="e.g. Dinner is ready!"
              placeholderTextColor={colors.textMuted}
              value={toastText}
              onChangeText={setToastText}
              returnKeyType="send"
              onSubmitEditing={handleSendToast}
            />
            <Pressable style={styles.secondaryActionBtn} onPress={handleSendToast}>
              <Text style={styles.secondaryBtnText}>Toast</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  backdropTap: {
    flex: 1,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderTopWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    paddingBottom: 34,
    gap: spacing.md,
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
  label: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  inputRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    color: colors.textPrimary,
    fontSize: 14,
  },
  primaryBtn: {
    paddingHorizontal: 18,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryActionBtn: {
    paddingHorizontal: 16,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  secondaryBtn: {
    flex: 1,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderSubtle,
    marginVertical: 2,
  },
  youtubeBtn: {
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  hint: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 15,
  },
});
