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
import { InputsModal } from '../components/InputsModal';
import { colors, radius, spacing } from '../theme/colors';

export const RemoteScreen: React.FC = () => {
  const {
    tvState,
    inputs,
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
    mediaRewind,
    mediaFastForward,
    switchInput,
    sendText,
    playYouTubeLink,
    sendEnter,
    sendBackspace,
  } = useRemote();

  const [navMode, setNavMode] = useState<'dpad' | 'trackpad'>('dpad');
  const [numpadOpen, setNumpadOpen] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [inputsOpen, setInputsOpen] = useState(false);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Minimal Mode Pill */}
      <View style={styles.segmented}>
        <Pressable
          style={[styles.segBtn, navMode === 'dpad' && styles.segBtnActive]}
          onPress={() => setNavMode('dpad')}
        >
          <Text style={[styles.segText, navMode === 'dpad' && styles.segTextActive]}>D-Pad</Text>
        </Pressable>
        <Pressable
          style={[styles.segBtn, navMode === 'trackpad' && styles.segBtnActive]}
          onPress={() => setNavMode('trackpad')}
        >
          <Text style={[styles.segText, navMode === 'trackpad' && styles.segTextActive]}>
            Trackpad
          </Text>
        </Pressable>
      </View>

      {/* Center Navigation Surface */}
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

      {/* Core 3-Button Row: Back, Home, Source */}
      <View style={styles.coreNavRow}>
        <Pressable
          accessibilityLabel="Back"
          style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}
          onPress={() => sendButton('BACK')}
        >
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </Pressable>

        <Pressable
          accessibilityLabel="Home"
          style={({ pressed }) => [styles.navBtn, styles.homeBtn, pressed && styles.pressed]}
          onPress={() => sendButton('HOME')}
        >
          <Ionicons name="home-outline" size={21} color={colors.textPrimary} />
        </Pressable>

        <Pressable
          accessibilityLabel="Input Source"
          style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}
          onPress={() => setInputsOpen(true)}
        >
          <Ionicons name="log-in-outline" size={21} color={colors.textPrimary} />
        </Pressable>
      </View>

      {/* Volume & Channel Pill Rockers + Mute / Keyboard / 123 */}
      <VolumeChannelBar
        volume={tvState.volume}
        muted={tvState.muted}
        onVolumeUp={volumeUp}
        onVolumeDown={volumeDown}
        onToggleMute={toggleMute}
        onChannelUp={channelUp}
        onChannelDown={channelDown}
        onOpenNumpad={() => setNumpadOpen(true)}
        onOpenKeyboard={() => setKeyboardOpen(true)}
      />

      {/* Minimal Media Bar */}
      <MediaControls
        onRewind={mediaRewind}
        onPlay={mediaPlay}
        onPause={mediaPause}
        onFastForward={mediaFastForward}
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
      />

      <InputsModal
        visible={inputsOpen}
        inputs={inputs}
        activeInputId={tvState.activeInputId}
        onSelect={switchInput}
        onClose={() => setInputsOpen(false)}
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
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xl,
    gap: spacing.xl,
    alignItems: 'center',
  },
  segmented: {
    flexDirection: 'row',
    width: 210,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 3,
  },
  segBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  segBtnActive: {
    backgroundColor: colors.surfaceElevated,
  },
  segText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  segTextActive: {
    color: colors.textPrimary,
    fontWeight: '700',
  },
  navCenter: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coreNavRow: {
    flexDirection: 'row',
    width: '100%',
    gap: spacing.md,
  },
  navBtn: {
    flex: 1,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  homeBtn: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.border,
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
});
