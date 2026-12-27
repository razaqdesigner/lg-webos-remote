import { NativeModules, Platform } from 'react-native';

export interface DiscoveredTV {
  name: string;
  ip: string;
  port: number;
  secure: boolean;
}

interface NativeDiscoveryModule {
  discoverTvs: () => Promise<DiscoveredTV[]>;
}

function getNativeDiscovery(): NativeDiscoveryModule | null {
  if (Platform.OS !== 'android') return null;
  const mod = NativeModules?.LgTvDiscovery as NativeDiscoveryModule | undefined;
  if (!mod || typeof mod.discoverTvs !== 'function') return null;
  return mod;
}

export function isNativeDiscoveryAvailable(): boolean {
  return getNativeDiscovery() !== null;
}

export async function discoverLgTvsOnWifi(): Promise<DiscoveredTV[]> {
  const mod = getNativeDiscovery();
  if (!mod) return [];
  const list = await mod.discoverTvs();
  if (!Array.isArray(list)) return [];
  return list.filter(
    (item): item is DiscoveredTV =>
      Boolean(item && typeof item.ip === 'string' && item.ip.trim().length > 0)
  );
}
