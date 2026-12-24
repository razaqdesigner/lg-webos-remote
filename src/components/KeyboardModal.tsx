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
  onPlayYouTubeLink: (urlOrId: string) => boolean;
  onSendEnter: () => void;
  onSendBackspace: () => void;
  onSendToast: (message: string) => void;
}

export const KeyboardModal: React.FC<KeyboardModalProps> = ({
  visible,
  onClose,
  onSendText,
  onPlayYouTubeLink,
  onSendEnter,
  onSendBackspace,
  onSendToast,
}) => {
  const [text, setText] = useState('');
  const [toastText, setToastText] = useState('');
  const [ytError, setYtError] = useState<string | null>(null);

  const handleSend = () => {
    if (!text.trim()) return;
    setYtError(null);
    onSendText(text);
    setText('');
  };

  const handlePlayYouTube = () => {
    if (!text.trim()) return;
    const ok = onPlayYouTubeLink(text.trim());
    if (!ok) {
      setYtError('Paste a valid YouTube link (e.g. https://youtu.be/...) or 11-char video ID.');
      return;
    }
    setYtError(null);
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

          <Text style={styles.label}>Type into TV input box or paste a YouTube link</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder="Text or YouTube link (youtu.be/...)"
              placeholderTextColor={colors.textMuted}
              value={text}
              onChangeText={(val) => {
                setText(val);
                if (ytError) setYtError(null);
              }}
              returnKeyType="send"
              onSubmitEditing={handleSend}
            />
            <Pressable style={styles.primaryBtn} onPress={handleSend}>
              <Text style={styles.primaryBtnText}>Send</Text>
            </Pressable>
          </View>

          <Pressable style={styles.youtubeBtn} onPress={handlePlayYouTube}>
            <Ionicons name="logo-youtube" size={18} color="#FF0000" />
            <Text style={styles.secondaryBtnText}>Play YouTube Link on TV</Text>
          </Pressable>
          {ytError ? (
            <Text style={styles.errorText}>{ytError}</Text>
          ) : (
            <Text style={styles.hint}>
              Paste any YouTube video/Shorts URL to open it directly on your TV.
            </Text>
          )}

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
  errorText: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '600',
  },
});
