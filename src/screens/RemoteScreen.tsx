import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRemote } from '../context/RemoteContext';
import { DPadControl } from '../components/DPadControl';
import { TrackpadControl } from '../components/TrackpadControl';
import { VolumeChannelBar } from '../components/VolumeChannelBar';
import { MediaControls } from '../components/MediaControls';
import { NumpadModal } from '../components/NumpadModal';
import { KeyboardModal } from '../components/KeyboardModal';
import { colors, radius, spacing } from '../theme/colors';

interface RemoteScreenProps {
  onOpenInputs: () => void;
}

export const RemoteScreen: React.FC<RemoteScreenProps> = ({ onOpenInputs }) => {
  const {
    tvState,
    sendButton,
    moveCursor,
    clickCursor,
    scrollCursor,
    volumeUp,
    volumeDown,
    toggleMute,
    channelUp,
    channelDown,
    mediaPlay,
    mediaPause,
    mediaStop,
    mediaRewind,
    mediaFastForward,
    powerOff,
    sendText,
    playYouTubeLink,
    sendEnter,
    sendBackspace,
    sendToast,
  } = useRemote();

  const [navMode, setNavMode] = useState<'dpad' | 'trackpad'>('dpad');
  const [numpadOpen, setNumpadOpen] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Action Row: Power, Nav Mode Switch, Inputs */}
      <View style={styles.topActions}>
        <Pressable
          accessibilityLabel="Power Off"
          style={({ pressed }) => [styles.powerBtn, pressed && styles.powerPressed]}
          onPress={powerOff}
        >
          <Ionicons name="power" size={22} color="#fff" />
        </Pressable>

        <View style={styles.segmented}>
          <Pressable
            style={[styles.segBtn, navMode === 'dpad' && styles.segBtnActive]}
            onPress={() => setNavMode('dpad')}
          >
            <Ionicons
              name="compass-outline"
              size={15}
              color={navMode === 'dpad' ? colors.textPrimary : colors.textMuted}
            />
            <Text style={[styles.segText, navMode === 'dpad' && styles.segTextActive]}>D-Pad</Text>
          </Pressable>
          <Pressable
            style={[styles.segBtn, navMode === 'trackpad' && styles.segBtnActive]}
            onPress={() => setNavMode('trackpad')}
          >
            <Ionicons
              name="hand-left-outline"
              size={15}
              color={navMode === 'trackpad' ? colors.textPrimary : colors.textMuted}
            />
            <Text style={[styles.segText, navMode === 'trackpad' && styles.segTextActive]}>
              Magic Pad
            </Text>
          </Pressable>
        </View>

        <Pressable
          accessibilityLabel="Inputs"
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          onPress={onOpenInputs}
        >
          <Ionicons name="log-in-outline" size={21} color={colors.textPrimary} />
        </Pressable>
      </View>

      {/* Center Navigation: D-Pad or Magic Trackpad */}
      <View style={styles.navCenter}>
        {navMode === 'dpad' ? (
          <DPadControl onPress={sendButton} />
        ) : (
          <TrackpadControl
            onMove={moveCursor}
            onClick={clickCursor}
            onScroll={scrollCursor}
          />
        )}
      </View>

      {/* Core Navigation Bar: Back, Home, Settings/Menu, Info, Exit */}
      <View style={styles.quickNavRow}>
        <Pressable
          accessibilityLabel="Back"
          style={({ pressed }) => [styles.navPill, pressed && styles.pressed]}
          onPress={() => sendButton('BACK')}
        >
          <Ionicons name="arrow-back" size={19} color={colors.textPrimary} />
          <Text style={styles.navLabel}>Back</Text>
        </Pressable>

        <Pressable
          accessibilityLabel="Home"
          style={({ pressed }) => [styles.navPill, styles.homePill, pressed && styles.pressed]}
          onPress={() => sendButton('HOME')}
        >
          <Ionicons name="home" size={19} color={colors.accent} />
          <Text style={[styles.navLabel, { color: colors.textPrimary }]}>Home</Text>
        </Pressable>

        <Pressable
          accessibilityLabel="Settings Menu"
          style={({ pressed }) => [styles.navPill, pressed && styles.pressed]}
          onPress={() => sendButton('MENU')}
        >
          <Ionicons name="settings-outline" size={19} color={colors.textPrimary} />
          <Text style={styles.navLabel}>Menu</Text>
        </Pressable>

        <Pressable
          accessibilityLabel="Exit"
          style={({ pressed }) => [styles.navPill, pressed && styles.pressed]}
          onPress={() => sendButton('EXIT')}
        >
          <Ionicons name="close-circle-outline" size={19} color={colors.textPrimary} />
          <Text style={styles.navLabel}>Exit</Text>
        </Pressable>
      </View>

      {/* Volume & Channel Rockers + Mute / Numpad / Keyboard */}
      <VolumeChannelBar
        volume={tvState.volume}
        muted={tvState.muted}
        channelNumber={tvState.channelNumber}
        onVolumeUp={volumeUp}
        onVolumeDown={volumeDown}
        onToggleMute={toggleMute}
        onChannelUp={channelUp}
        onChannelDown={channelDown}
        onOpenNumpad={() => setNumpadOpen(true)}
        onOpenKeyboard={() => setKeyboardOpen(true)}
      />

      {/* Media Playback & LG Color Keys */}
      <MediaControls
        onRewind={mediaRewind}
        onPlay={mediaPlay}
        onPause={mediaPause}
        onStop={mediaStop}
        onFastForward={mediaFastForward}
        onColorButton={(btn) => sendButton(btn)}
      />

      <NumpadModal
        visible={numpadOpen}
        onClose={() => setNumpadOpen(false)}
        onPressKey={sendButton}
      />

      <KeyboardModal
        visible={keyboardOpen}
        onClose={() => setKeyboardOpen(false)}
        onSendText={sendText}
        onPlayYouTubeLink={playYouTubeLink}
        onSendEnter={sendEnter}
        onSendBackspace={sendBackspace}
        onSendToast={sendToast}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
    alignItems: 'center',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    gap: spacing.sm,
  },
  powerBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.accent,
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  powerPressed: {
    opacity: 0.8,
  },
  iconBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmented: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
  },
  segBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  segBtnActive: {
    backgroundColor: colors.surfaceElevated,
  },
  segText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  segTextActive: {
    color: colors.textPrimary,
  },
  navCenter: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  quickNavRow: {
    flexDirection: 'row',
    width: '100%',
    gap: spacing.sm,
  },
  navPill: {
    flex: 1,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  homePill: {
    borderColor: colors.accentBorder,
    backgroundColor: colors.accentSoft,
  },
  navLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
});
