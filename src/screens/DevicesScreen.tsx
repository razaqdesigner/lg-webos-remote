import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRemote } from '../context/RemoteContext';
import { isValidIPv4 } from '../services/webosProtocol';
import {
  DiscoveredTV,
  discoverLgTvsOnWifi,
  isNativeDiscoveryAvailable,
} from '../services/tvDiscovery';
import { colors, radius, spacing } from '../theme/colors';

export const DevicesScreen: React.FC = () => {
  const {
    tvs,
    activeTV,
    status,
    statusMessage,
    demoMode,
    connectionLogs,
    selectTV,
    addTV,
    connectDiscoveredTV,
    updateTV,
    deleteTV,
    clearPairingKey,
    clearLogs,
    connectActiveTV,
    disconnectTV,
    toggleDemoMode,
  } = useRemote();

  const [scanning, setScanning] = useState(false);
  const [scanDone, setScanDone] = useState(false);
  const [discovered, setDiscovered] = useState<DiscoveredTV[]>([]);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Advanced manual entry state
  const [name, setName] = useState('');
  const [ip, setIp] = useState('');
  const [secure, setSecure] = useState(true);
  const [bridgeInput, setBridgeInput] = useState(activeTV?.bridgeUrl ?? '');
  const [formError, setFormError] = useState<string | null>(null);

  const canAutoScan = isNativeDiscoveryAvailable();

  const handleScanWifi = useCallback(async () => {
    if (!canAutoScan || scanning) return;
    setScanning(true);
    setScanDone(false);
    try {
      const results = await discoverLgTvsOnWifi();
      setDiscovered(results);
    } catch {
      setDiscovered([]);
    } finally {
      setScanning(false);
      setScanDone(true);
    }
  }, [canAutoScan, scanning]);

  // Automatically scan Wi-Fi once when the screen opens in the standalone APK
  useEffect(() => {
    if (canAutoScan && status !== 'connected') {
      void handleScanWifi();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canAutoScan]);

  const handleAddManualTV = () => {
    const trimmedName = name.trim() || 'LG WebOS TV';
    const trimmedIp = ip.trim();
    if (!isValidIPv4(trimmedIp)) {
      setFormError('Enter a valid local IPv4 address (e.g. 192.168.1.88)');
      return;
    }
    setFormError(null);
    addTV({
      name: trimmedName,
      ip: trimmedIp,
      port: secure ? 3001 : 3000,
      secure,
    });
    setName('');
    setIp('');
  };

  const handleEnableBridge = () => {
    if (!activeTV) return;
    const cleanBridge = bridgeInput.trim();
    if (!cleanBridge) return;
    const updated = {
      ...activeTV,
      secure: true,
      port: 3001,
      bridgeUrl: cleanBridge,
    };
    updateTV(updated);
    connectActiveTV(updated);
  };

  const handleDisableBridge = () => {
    if (!activeTV) return;
    const updated = {
      ...activeTV,
      secure: true,
      port: 3001,
      bridgeUrl: undefined,
    };
    setBridgeInput('');
    updateTV(updated);
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View>
        <Text style={styles.title}>Connect to Your LG TV</Text>
        <Text style={styles.subtitle}>{statusMessage}</Text>
      </View>

      {/* One-Tap Wi-Fi Auto-Discovery Card */}
      <View style={styles.card}>
        <View style={styles.switchRow}>
          <View style={styles.switchInfo}>
            <Text style={styles.cardTitle}>Nearby LG TVs on Wi-Fi</Text>
            <Text style={styles.cardSub}>
              Make sure your phone and LG TV are on the same Wi-Fi, then tap your TV to pair.
            </Text>
          </View>
          {scanning && <ActivityIndicator size="small" color={colors.accent} />}
        </View>

        {canAutoScan ? (
          <>
            {discovered.length > 0 && (
              <View style={styles.discoveredList}>
                {discovered.map((tv) => (
                  <Pressable
                    key={tv.ip}
                    style={({ pressed }) => [styles.discoveredRow, pressed && styles.pressed]}
                    onPress={() => connectDiscoveredTV(tv)}
                  >
                    <View style={styles.tvIconCircle}>
                      <Ionicons name="tv" size={20} color={colors.accent} />
                    </View>
                    <View style={styles.tvInfo}>
                      <Text style={styles.tvName}>{tv.name}</Text>
                      <Text style={styles.tvMeta}>Tap to connect &amp; pair</Text>
                    </View>
                    <View style={styles.pairPill}>
                      <Text style={styles.pairPillText}>Pair</Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            )}

            {scanDone && discovered.length === 0 && (
              <Text style={styles.emptyScanText}>
                No LG TV found yet. Check that your TV is turned on and connected to the same
                Wi-Fi, then tap Scan Again.
              </Text>
            )}

            <Pressable
              style={[styles.primaryBtn, scanning && styles.btnDisabled]}
              onPress={() => void handleScanWifi()}
              disabled={scanning}
            >
              <Ionicons name="search" size={17} color="#fff" />
              <Text style={styles.primaryBtnText}>
                {scanning ? 'Scanning Wi-Fi...' : 'Scan Wi-Fi for LG TVs'}
              </Text>
            </Pressable>
          </>
        ) : (
          <Text style={styles.emptyScanText}>
            Automatic Wi-Fi TV scan works in the installed Android APK. In Expo Go, open Advanced
            Setup below to connect manually.
          </Text>
        )}
      </View>

      {/* Saved TVs List */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Saved TVs</Text>
        {tvs.map((tv) => {
          const isSelected = activeTV?.id === tv.id;
          return (
            <Pressable
              key={tv.id}
              style={[styles.tvRow, isSelected && styles.tvRowSelected]}
              onPress={() => selectTV(tv.id)}
            >
              <Ionicons
                name="tv-outline"
                size={22}
                color={isSelected ? colors.accent : colors.textSecondary}
              />
              <View style={styles.tvInfo}>
                <Text style={styles.tvName}>{tv.name}</Text>
                <Text style={styles.tvMeta}>
                  {tv.clientKey ? 'Paired · Ready to connect' : 'Tap Connect to pair on TV'}
                </Text>
              </View>
              {tv.clientKey && (
                <Pressable style={styles.trashBtn} onPress={() => clearPairingKey(tv.id)}>
                  <Ionicons name="key-outline" size={18} color={colors.warning} />
                </Pressable>
              )}
              {tvs.length > 1 && (
                <Pressable style={styles.trashBtn} onPress={() => deleteTV(tv.id)}>
                  <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
                </Pressable>
              )}
            </Pressable>
          );
        })}

        <View style={styles.actionRow}>
          <Pressable style={styles.primaryBtn} onPress={() => connectActiveTV()}>
            <Ionicons name="wifi" size={17} color="#fff" />
            <Text style={styles.primaryBtnText}>
              {status === 'connected' ? 'Reconnect TV' : 'Connect'}
            </Text>
          </Pressable>
          {status !== 'disconnected' && !demoMode && (
            <Pressable style={styles.secondaryBtn} onPress={disconnectTV}>
              <Text style={styles.secondaryBtnText}>Disconnect</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Collapsible Advanced Section (Hidden from everyday users by default) */}
      <Pressable
        style={styles.advancedToggle}
        onPress={() => setShowAdvanced((prev) => !prev)}
      >
        <Text style={styles.advancedToggleText}>Advanced Setup &amp; Diagnostics</Text>
        <Ionicons
          name={showAdvanced ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={colors.textMuted}
        />
      </Pressable>

      {showAdvanced && (
        <View style={styles.advancedGroup}>
          {/* Demo Mode Toggle */}
          <View style={styles.card}>
            <View style={styles.switchRow}>
              <View style={styles.switchInfo}>
                <Text style={styles.cardTitle}>Demo Simulator Mode</Text>
                <Text style={styles.cardSub}>
                  Try all buttons without a physical TV connected
                </Text>
              </View>
              <Switch
                value={demoMode}
                onValueChange={toggleDemoMode}
                trackColor={{ false: colors.border, true: colors.accent }}
                thumbColor="#fff"
              />
            </View>
          </View>

          {/* Manual IP Entry */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Add TV by IP Address</Text>
            <TextInput
              style={styles.input}
              placeholder="TV Name (e.g. Living Room LG)"
              placeholderTextColor={colors.textMuted}
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={styles.input}
              placeholder="TV IP Address (e.g. 192.168.1.88)"
              placeholderTextColor={colors.textMuted}
              value={ip}
              onChangeText={setIp}
              keyboardType="numbers-and-punctuation"
              autoCapitalize="none"
            />
            <View style={styles.switchRow}>
              <View style={styles.switchInfo}>
                <Text style={styles.smallLabel}>Prefer Encrypted Port 3001 (Recommended)</Text>
                <Text style={styles.cardSub}>
                  App automatically falls back between Port 3001 and 3000.
                </Text>
              </View>
              <Switch
                value={secure}
                onValueChange={setSecure}
                trackColor={{ false: colors.border, true: colors.accent }}
                thumbColor="#fff"
              />
            </View>
            {formError && <Text style={styles.errorText}>{formError}</Text>}
            <Pressable style={styles.secondaryBtnFull} onPress={handleAddManualTV}>
              <Ionicons name="add-circle-outline" size={18} color={colors.textPrimary} />
              <Text style={styles.secondaryBtnText}>Save TV Profile</Text>
            </Pressable>
          </View>

          {/* Optional Local PC Bridge (only needed for Expo Go) */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Optional PC Bridge (Expo Go Only)</Text>
            <Text style={styles.cardSub}>
              Not needed in the installed Android APK. Only used if testing inside Expo Go.
            </Text>
            <TextInput
              style={styles.input}
              placeholder="PC Bridge Address (e.g. 192.168.1.148:3030)"
              placeholderTextColor={colors.textMuted}
              value={bridgeInput}
              onChangeText={setBridgeInput}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <View style={styles.actionRow}>
              <Pressable style={styles.secondaryBtnFullFlex} onPress={handleEnableBridge}>
                <Text style={styles.secondaryBtnText}>Use Bridge</Text>
              </Pressable>
              {activeTV?.bridgeUrl && (
                <Pressable style={styles.secondaryBtn} onPress={handleDisableBridge}>
                  <Text style={styles.secondaryBtnText}>Direct</Text>
                </Pressable>
              )}
            </View>
          </View>

          {/* Connection Log */}
          {connectionLogs.length > 0 && (
            <View style={styles.card}>
              <View style={styles.switchRow}>
                <Text style={styles.cardTitle}>Connection Log</Text>
                <Pressable onPress={clearLogs}>
                  <Text style={styles.clearText}>Clear</Text>
                </Pressable>
              </View>
              <View style={styles.logBox}>
                {connectionLogs.slice(0, 8).map((entry, idx) => (
                  <Text key={`${idx}_${entry.slice(0, 12)}`} style={styles.logLine}>
                    {entry}
                  </Text>
                ))}
              </View>
            </View>
          )}
        </View>
      )}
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
  title: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  cardTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  cardSub: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  smallLabel: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  switchInfo: {
    flex: 1,
  },
  discoveredList: {
    gap: spacing.sm,
  },
  discoveredRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    padding: spacing.md,
    gap: spacing.md,
  },
  tvIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pairPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  pairPillText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyScanText: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  tvRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
  },
  tvRowSelected: {
    borderColor: colors.accentBorder,
    backgroundColor: colors.accentSoft,
  },
  tvInfo: {
    flex: 1,
    gap: 2,
  },
  tvName: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  tvMeta: {
    color: colors.textMuted,
    fontSize: 12,
  },
  trashBtn: {
    padding: 6,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 4,
  },
  primaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryBtn: {
    paddingHorizontal: 16,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnFull: {
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnFullFlex: {
    flex: 1,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  advancedToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  advancedToggleText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  advancedGroup: {
    gap: spacing.md,
  },
  input: {
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    color: colors.textPrimary,
    fontSize: 14,
  },
  errorText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '600',
  },
  clearText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  logBox: {
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.md,
    gap: 5,
  },
  logLine: {
    color: colors.textSecondary,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
});
