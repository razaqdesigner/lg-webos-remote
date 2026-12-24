import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { RemoteProvider, useRemote } from './src/context/RemoteContext';
import { useHardwareVolumeButtons } from './src/hooks/useHardwareVolumeButtons';
import { StatusHeader } from './src/components/StatusHeader';
import { TabBar, TabKey } from './src/components/TabBar';
import { RemoteScreen } from './src/screens/RemoteScreen';
import { AppsScreen } from './src/screens/AppsScreen';
import { InputsScreen } from './src/screens/InputsScreen';
import { DevicesScreen } from './src/screens/DevicesScreen';
import { colors } from './src/theme/colors';

function AppShell() {
  const [activeTab, setActiveTab] = useState<TabKey>('remote');
  const { volumeUp, volumeDown } = useRemote();

  useHardwareVolumeButtons(volumeUp, volumeDown, true);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar style="light" />
      <View style={styles.frame}>
        <StatusHeader onOpenDevices={() => setActiveTab('devices')} />
        <View style={styles.body}>
          {activeTab === 'remote' && (
            <RemoteScreen onOpenInputs={() => setActiveTab('inputs')} />
          )}
          {activeTab === 'apps' && <AppsScreen />}
          {activeTab === 'inputs' && <InputsScreen />}
          {activeTab === 'devices' && <DevicesScreen />}
        </View>
        <TabBar activeTab={activeTab} onSelect={setActiveTab} />
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <RemoteProvider>
        <AppShell />
      </RemoteProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  frame: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    backgroundColor: colors.bg,
  },
  body: {
    flex: 1,
  },
});
