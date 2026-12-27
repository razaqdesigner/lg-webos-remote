import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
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
    selectTV,
    connectDiscoveredTV,
    deleteTV,
    connectActiveTV,
    disconnectTV,
  } = useRemote();

  const [scanning, setScanning] = useState(false);
  const [scanDone, setScanDone] = useState(false);
  const [discovered, setDiscovered] = useState<DiscoveredTV[]>([]);
  const [showManual, setShowManual] = useState(false);

  const [manualName, setManualName] = useState('');
  const [manualIp, setManualIp] = useState('');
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

  useEffect(() => {
    if (canAutoScan && status !== 'connected') {
      void handleScanWifi();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canAutoScan]);

  const handleManualConnect = () => {
    const trimmedIp = manualIp.trim();
    if (!isValidIPv4(trimmedIp)) {
      setFormError('Enter a valid TV IP address (e.g. 192.168.1.88)');
      return;
    }
    setFormError(null);
    connectDiscoveredTV({
      name: manualName.trim() || 'LG TV',
      ip: trimmedIp,
      port: 3001,
      secure: true,
    });
    setManualName('');
    setManualIp('');
    setShowManual(false);
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Your TVs</Text>
        <Text style={styles.subtitle}>{statusMessage}</Text>
      </View>

      {/* Nearby TVs Discovery Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderText}>
            <Text style={styles.cardTitle}>Nearby LG TVs</Text>
            <Text style={styles.cardSub}>
              Connect your phone and TV to the same Wi-Fi, then tap your TV to pair.
            </Text>
          </View>
          {scanning && <ActivityIndicator size="small" color={colors.accent} />}
        </View>

        {discovered.length > 0 && (
          <View style={styles.list}>
            {discovered.map((tv) => (
              <Pressable
                key={tv.ip}
                style={({ pressed }) => [styles.discoveredRow, pressed && styles.pressed]}
                onPress={() => connectDiscoveredTV(tv)}
              >
                <View style={styles.iconCircle}>
                  <Ionicons name="tv" size={19} color={colors.textPrimary} />
                </View>
                <View style={styles.tvInfo}>
                  <Text style={styles.tvName}>{tv.name}</Text>
                  <Text style={styles.tvMeta}>Tap to pair</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </Pressable>
            ))}
          </View>
        )}

        {scanDone && discovered.length === 0 && (
          <Text style={styles.emptyText}>
            No LG TV found on this Wi-Fi. Make sure your TV is powered on and try scanning again.
          </Text>
        )}

        <Pressable
          style={[styles.primaryBtn, scanning && styles.btnDisabled]}
          onPress={() => void handleScanWifi()}
          disabled={scanning || !canAutoScan}
        >
          <Ionicons name="search" size={17} color="#fff" />
          <Text style={styles.primaryBtnText}>
            {scanning ? 'Searching Wi-Fi…' : 'Scan for LG TVs'}
          </Text>
        </Pressable>
      </View>

      {/* Saved TVs */}
      {tvs.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Saved</Text>
          <View style={styles.list}>
            {tvs.map((tv) => {
              const isSelected = activeTV?.id === tv.id;
              const isConnected = isSelected && status === 'connected';
              return (
                <Pressable
                  key={tv.id}
                  style={({ pressed }) => [
                    styles.tvRow,
                    isSelected && styles.tvRowSelected,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => {
                    selectTV(tv.id);
                    if (!isConnected) connectActiveTV(tv);
                  }}
                >
                  <View style={[styles.iconCircle, isConnected && styles.iconCircleActive]}>
                    <Ionicons
                      name="tv-outline"
                      size={19}
                      color={isConnected ? colors.success : colors.textSecondary}
                    />
                  </View>
                  <View style={styles.tvInfo}>
                    <Text style={styles.tvName}>{tv.name}</Text>
                    <Text style={styles.tvMeta}>
                      {isConnected ? 'Connected' : tv.clientKey ? 'Paired' : 'Tap to connect'}
                    </Text>
                  </View>
                  {isConnected ? (
                    <Pressable style={styles.disconnectPill} onPress={disconnectTV}>
                      <Text style={styles.disconnectText}>Disconnect</Text>
                    </Pressable>
                  ) : (
                    <Pressable style={styles.removeBtn} onPress={() => deleteTV(tv.id)}>
                      <Ionicons name="trash-outline" size={17} color={colors.textMuted} />
                    </Pressable>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* Subtle Manual IP Fallback */}
      <Pressable style={styles.manualLink} onPress={() => setShowManual((v) => !v)}>
        <Text style={styles.manualLinkText}>
          {showManual ? 'Hide manual connection' : "Can't find your TV? Enter IP manually"}
        </Text>
      </Pressable>

      {showManual && (
        <View style={styles.card}>
          <TextInput
            style={styles.input}
            placeholder="TV Name (optional)"
            placeholderTextColor={colors.textMuted}
            value={manualName}
            onChangeText={setManualName}
          />
          <TextInput
            style={styles.input}
            placeholder="TV IP Address (e.g. 192.168.1.88)"
            placeholderTextColor={colors.textMuted}
            value={manualIp}
            onChangeText={setManualIp}
            keyboardType="numbers-and-punctuation"
            autoCapitalize="none"
          />
          {formError && <Text style={styles.errorText}>{formError}</Text>}
          <Pressable style={styles.secondaryBtn} onPress={handleManualConnect}>
            <Text style={styles.secondaryBtnText}>Connect</Text>
          </Pressable>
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
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
    gap: spacing.xl,
  },
  header: {
    gap: 4,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 13,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.lg,
    gap: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  cardHeaderText: {
    flex: 1,
    gap: 3,
  },
  cardTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  cardSub: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    paddingLeft: 4,
  },
  list: {
    gap: spacing.sm,
  },
  discoveredRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
  },
  tvRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.md,
    gap: spacing.md,
  },
  tvRowSelected: {
    borderColor: colors.border,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleActive: {
    backgroundColor: colors.successSoft,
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
  disconnectPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceElevated,
  },
  disconnectText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  removeBtn: {
    padding: 8,
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  primaryBtn: {
    height: 48,
    borderRadius: radius.pill,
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
  manualLink: {
    alignSelf: 'center',
    paddingVertical: spacing.xs,
  },
  manualLinkText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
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
  secondaryBtn: {
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
});
