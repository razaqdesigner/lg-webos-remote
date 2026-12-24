import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRemote } from '../context/RemoteContext';
import { isValidIPv4 } from '../services/webosProtocol';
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
    updateTV,
    deleteTV,
    clearPairingKey,
    clearLogs,
    connectActiveTV,
    disconnectTV,
    toggleDemoMode,
  } = useRemote();

  const [name, setName] = useState('');
  const [ip, setIp] = useState('');
  const [secure, setSecure] = useState(false);
  const [bridgeInput, setBridgeInput] = useState(activeTV?.bridgeUrl ?? '');
  const [formError, setFormError] = useState<string | null>(null);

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
      secure: false,
      port: 3000,
      bridgeUrl: undefined,
    };
    setBridgeInput('');
    updateTV(updated);
  };

  const handleAddTV = () => {
    const trimmedName = name.trim() || 'LG WebOS TV';
    const trimmedIp = ip.trim();
    if (!isValidIPv4(trimmedIp)) {
      setFormError('Enter a valid local IPv4 address (e.g. 192.168.1.50)');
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

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View>
        <Text style={styles.title}>LG TVs & Connection</Text>
        <Text style={styles.subtitle}>{statusMessage}</Text>
      </View>

      {/* Demo Mode Toggle Card */}
      <View style={styles.card}>
        <View style={styles.switchRow}>
          <View style={styles.switchInfo}>
            <Text style={styles.cardTitle}>Demo Simulator Mode</Text>
            <Text style={styles.cardSub}>
              Test all buttons, trackpad, apps & inputs without a TV on Wi-Fi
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

      {/* Saved TVs List */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Saved LG TVs</Text>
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
                  {tv.secure ? 'wss' : 'ws'}://{tv.ip}:{tv.port}
                  {tv.bridgeUrl ? ` · Bridge (${tv.bridgeUrl})` : ''}
                  {tv.clientKey ? ' · Paired' : ' · Not paired yet'}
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
              {status === 'connected' ? 'Reconnect TV' : 'Connect & Pair'}
            </Text>
          </Pressable>
          {status !== 'disconnected' && !demoMode && (
            <Pressable style={styles.secondaryBtn} onPress={disconnectTV}>
              <Text style={styles.secondaryBtnText}>Disconnect</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Local PC Bridge Card for webOS 22+ (Port 3001 Self-Signed WSS) */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Local PC Bridge (For Port 3001 / webOS 22+)</Text>
        <Text style={styles.cardSub}>
          If Port 3000 resets, run &quot;npm run bridge&quot; on your PC and enter the Bridge Address
          shown in your terminal (e.g. 192.168.1.148:3030).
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
          <Pressable style={styles.primaryBtn} onPress={handleEnableBridge}>
            <Ionicons name="shield-checkmark-outline" size={17} color="#fff" />
            <Text style={styles.primaryBtnText}>Connect via Bridge (3001)</Text>
          </Pressable>
          {activeTV?.bridgeUrl && (
            <Pressable style={styles.secondaryBtn} onPress={handleDisableBridge}>
              <Text style={styles.secondaryBtnText}>Direct</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Live Connection Diagnostics Log */}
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

      {/* Add TV Form */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Add LG WebOS TV</Text>
        <TextInput
          style={styles.input}
          placeholder="TV Name (e.g. Bedroom LG C3)"
          placeholderTextColor={colors.textMuted}
          value={name}
          onChangeText={setName}
        />
        <TextInput
          style={styles.input}
          placeholder="TV Local IP Address (e.g. 192.168.1.42)"
          placeholderTextColor={colors.textMuted}
          value={ip}
          onChangeText={setIp}
          keyboardType="numbers-and-punctuation"
          autoCapitalize="none"
        />
        <View style={styles.switchRow}>
          <View style={styles.switchInfo}>
            <Text style={styles.smallLabel}>Use TLS / WSS (Port 3001)</Text>
            <Text style={styles.cardSub}>
              Default is WS on Port 3000. Enable for newer webOS 22+ if 3000 is closed.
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
        <Pressable style={styles.secondaryBtnFull} onPress={handleAddTV}>
          <Ionicons name="add-circle-outline" size={18} color={colors.textPrimary} />
          <Text style={styles.secondaryBtnText}>Save TV Profile</Text>
        </Pressable>
      </View>

      {/* Setup Guide */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>LG TV Setup Checklist</Text>
        <Text style={styles.guideStep}>
          1. Connect your phone and LG TV to the same Wi-Fi network.
        </Text>
        <Text style={styles.guideStep}>
          2. On your LG TV, open Settings → Network → Wi-Fi Connection to find the TV IP address.
        </Text>
        <Text style={styles.guideStep}>
          3. Enable Settings → General → External Devices → TV On With Mobile (and LG Connect Apps on older webOS).
        </Text>
        <Text style={styles.guideStep}>
          4. Tap Connect & Pair above, then press Accept on the TV screen. Your pairing key is saved automatically.
        </Text>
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
  secondaryBtnText: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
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
  guideStep: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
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
});
