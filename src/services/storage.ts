import AsyncStorage from '@react-native-async-storage/async-storage';
import { TVProfile } from '../types/webos';

const TVS_STORAGE_KEY = '@lg_webos_remote/tvs_v1';
const ACTIVE_TV_STORAGE_KEY = '@lg_webos_remote/active_tv_v1';

export const DEFAULT_TV_PROFILES: TVProfile[] = [];

export async function loadSavedTVs(): Promise<TVProfile[]> {
  try {
    const raw = await AsyncStorage.getItem(TVS_STORAGE_KEY);
    if (!raw) return DEFAULT_TV_PROFILES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((t: TVProfile) => t.id !== 'living-room-lg') as TVProfile[];
    }
    return DEFAULT_TV_PROFILES;
  } catch {
    return DEFAULT_TV_PROFILES;
  }
}

export async function saveTVs(tvs: TVProfile[]): Promise<void> {
  try {
    await AsyncStorage.setItem(TVS_STORAGE_KEY, JSON.stringify(tvs));
  } catch {
    // Ignore storage errors gracefully
  }
}

export async function loadActiveTVId(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(ACTIVE_TV_STORAGE_KEY);
  } catch {
    return null;
  }
}

export async function saveActiveTVId(id: string): Promise<void> {
  try {
    await AsyncStorage.setItem(ACTIVE_TV_STORAGE_KEY, id);
  } catch {
    // Ignore storage errors gracefully
  }
}
