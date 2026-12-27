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
}

export const KeyboardModal: React.FC<KeyboardModalProps> = ({
  visible,
  onClose,
  onSendText,
  onPlayYouTubeLink,
  onSendEnter,
  onSendBackspace,
}) => {
  const [text, setText] = useState('');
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
      setYtError('Paste a valid YouTube link (e.g. https://youtu.be/...)');
      return;
    }
    setYtError(null);
    setText('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.backdropTap} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>Keyboard</Text>
            <Pressable style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={18} color={colors.textPrimary} />
            </Pressable>
          </View>

          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder="Type text or paste YouTube link..."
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
          {ytError && <Text style={styles.errorText}>{ytError}</Text>}

          <View style={styles.quickRow}>
            <Pressable style={styles.secondaryBtn} onPress={onSendBackspace}>
              <Ionicons name="backspace-outline" size={18} color={colors.textPrimary} />
              <Text style={styles.secondaryBtnText}>Backspace</Text>
            </Pressable>
            <Pressable style={styles.secondaryBtn} onPress={onSendEnter}>
              <Ionicons name="return-down-back-outline" size={18} color={colors.textPrimary} />
              <Text style={styles.secondaryBtnText}>Enter</Text>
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
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: 34,
    gap: spacing.md,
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
    borderColor: colors.borderSubtle,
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
  youtubeBtn: {
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  errorText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '600',
  },
});
