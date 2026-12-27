import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import {
  ConnectionStatus,
  PointerButton,
  TVProfile,
  TVState,
  WebOSApp,
  WebOSInput,
} from '../types/webos';
import { LGWebOSClient } from '../services/webosClient';
import { extractYouTubeVideoId } from '../services/webosProtocol';
import { getAppBrandInfo } from '../services/appBranding';
import {
  DEFAULT_TV_PROFILES,
  loadActiveTVId,
  loadSavedTVs,
  saveActiveTVId,
  saveTVs,
} from '../services/storage';
import { triggerHaptic } from '../services/haptics';

export const POPULAR_LG_APPS: WebOSApp[] = [
  { id: 'netflix', title: 'Netflix', iconColor: '#E50914', category: 'Streaming' },
  { id: 'youtube.leanback.v4', title: 'YouTube', iconColor: '#FF0000', category: 'Video' },
  { id: 'amazon', title: 'Prime Video', iconColor: '#00A8E1', category: 'Streaming' },
  { id: 'com.disney.disneyplus-prod', title: 'Disney+', iconColor: '#113CCF', category: 'Streaming' },
  { id: 'spotify-beehive', title: 'Spotify', iconColor: '#1DB954', category: 'Music' },
  { id: 'com.apple.appletv', title: 'Apple TV', iconColor: '#A3A3A3', category: 'Streaming' },
  { id: 'com.webos.app.browser', title: 'Web Browser', iconColor: '#38BDF8', category: 'Utility' },
  { id: 'com.webos.app.livetv', title: 'Live TV', iconColor: '#F59E0B', category: 'Broadcast' },
];

export const DEFAULT_DEMO_INPUTS: WebOSInput[] = [
  { id: 'HDMI_1', label: 'HDMI 1 · Apple TV 4K', appId: 'com.webos.app.hdmi1', connected: true },
  { id: 'HDMI_2', label: 'HDMI 2 · PlayStation 5', appId: 'com.webos.app.hdmi2', connected: true },
  { id: 'HDMI_3', label: 'HDMI 3 · Soundbar (eARC)', appId: 'com.webos.app.hdmi3', connected: true },
  { id: 'HDMI_4', label: 'HDMI 4', appId: 'com.webos.app.hdmi4', connected: false },
];

const INITIAL_TV_STATE: TVState = {
  volume: 24,
  muted: false,
  channelNumber: '12',
  channelName: 'Live TV HD',
  activeAppId: 'netflix',
  activeAppName: 'Netflix',
  activeInputId: 'HDMI_1',
  powerOn: true,
  lastAction: 'Ready',
};

interface RemoteContextValue {
  tvs: TVProfile[];
  activeTV: TVProfile | null;
  status: ConnectionStatus;
  statusMessage: string;
  demoMode: boolean;
  tvState: TVState;
  apps: WebOSApp[];
  inputs: WebOSInput[];
  connectionLogs: string[];
  selectTV: (id: string) => void;
  addTV: (tv: Omit<TVProfile, 'id'>) => void;
  connectDiscoveredTV: (tv: Omit<TVProfile, 'id'>) => void;
  updateTV: (tv: TVProfile) => void;
  deleteTV: (id: string) => void;
  clearPairingKey: (id: string) => void;
  clearLogs: () => void;
  connectActiveTV: (overrideProfile?: TVProfile) => void;
  disconnectTV: () => void;
  toggleDemoMode: (enabled: boolean) => void;
  refreshAppsAndInputs: () => Promise<void>;

  // Remote commands
  sendButton: (button: PointerButton) => void;
  moveCursor: (dx: number, dy: number) => void;
  clickCursor: () => void;
  scrollCursor: (dx: number, dy: number) => void;
  volumeUp: () => void;
  volumeDown: () => void;
  toggleMute: () => void;
  channelUp: () => void;
  channelDown: () => void;
  mediaPlay: () => void;
  mediaPause: () => void;
  mediaStop: () => void;
  mediaRewind: () => void;
  mediaFastForward: () => void;
  powerOff: () => void;
  launchApp: (app: WebOSApp) => void;
  switchInput: (input: WebOSInput) => void;
  sendText: (text: string) => void;
  playYouTubeLink: (urlOrId: string) => boolean;
  sendEnter: () => void;
  sendBackspace: () => void;
  sendToast: (message: string) => void;
}

const RemoteContext = createContext<RemoteContextValue | null>(null);

export const RemoteProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tvs, setTvs] = useState<TVProfile[]>(DEFAULT_TV_PROFILES);
  const [activeTVId, setActiveTVId] = useState<string>(DEFAULT_TV_PROFILES[0]?.id ?? '');
  const [demoMode, setDemoMode] = useState<boolean>(false);
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [statusMessage, setStatusMessage] = useState<string>('Select a TV to connect');
  const [tvState, setTvState] = useState<TVState>(INITIAL_TV_STATE);
  const [apps, setApps] = useState<WebOSApp[]>(POPULAR_LG_APPS);
  const [inputs, setInputs] = useState<WebOSInput[]>(DEFAULT_DEMO_INPUTS);
  const [connectionLogs, setConnectionLogs] = useState<string[]>([]);

  const clientRef = useRef<LGWebOSClient | null>(null);
  const userDisconnectedRef = useRef<boolean>(false);

  const activeTV = useMemo(
    () => tvs.find((t) => t.id === activeTVId) ?? tvs[0] ?? null,
    [tvs, activeTVId]
  );
  const activeTVRef = useRef<TVProfile | null>(activeTV);
  activeTVRef.current = activeTV;

  // Initialize LGWebOSClient once
  useEffect(() => {
    const client = new LGWebOSClient({
      onStatusChange: (nextStatus, message) => {
        setStatus(nextStatus);
        if (message) setStatusMessage(message);
      },
      onClientKeyReceived: (tvId, clientKey) => {
        setTvs((prev) => {
          const updated = prev.map((t) =>
            t.id === tvId
              ? { ...t, clientKey, lastConnectedAt: new Date().toISOString() }
              : t
          );
          void saveTVs(updated);
          return updated;
        });
      },
      onVolumeInfo: (volume, muted) => {
        setTvState((prev) => ({ ...prev, volume, muted }));
      },
      onChannelInfo: (channelNumber, channelName) => {
        setTvState((prev) => ({ ...prev, channelNumber, channelName }));
      },
      onForegroundApp: (appId) => {
        setTvState((prev) => ({
          ...prev,
          activeAppId: appId,
          activeAppName: POPULAR_LG_APPS.find((a) => a.id === appId)?.title ?? appId,
        }));
      },
      onLog: (entry) => {
        setConnectionLogs((prev) => [entry, ...prev].slice(0, 25));
      },
    });

    clientRef.current = client;
    return () => {
      client.disconnect();
      clientRef.current = null;
    };
  }, []);

  // Hydrate saved TVs from AsyncStorage and auto-connect to previously paired TV
  useEffect(() => {
    let mounted = true;
    (async () => {
      const [loadedTVs, loadedActiveId] = await Promise.all([loadSavedTVs(), loadActiveTVId()]);
      if (!mounted) return;
      setTvs(loadedTVs);
      const selected =
        (loadedActiveId && loadedTVs.find((t) => t.id === loadedActiveId)) || loadedTVs[0] || null;
      if (selected) {
        setActiveTVId(selected.id);
        if (selected.clientKey && !userDisconnectedRef.current) {
          clientRef.current?.connect(selected);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Automatically reconnect whenever the app returns to the foreground (unless user disconnected)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active' && !userDisconnectedRef.current && !demoMode) {
        const current = activeTVRef.current;
        if (current && current.clientKey) {
          clientRef.current?.ensureConnected(current);
        }
      }
    });
    return () => sub.remove();
  }, [demoMode]);

  const setLastAction = useCallback((action: string) => {
    setTvState((prev) => ({ ...prev, lastAction: action }));
  }, []);

  const toggleDemoMode = useCallback((enabled: boolean) => {
    setDemoMode(enabled);
    if (enabled) {
      clientRef.current?.disconnect();
      setStatus('demo');
      setStatusMessage('Demo Mode active');
      setApps(POPULAR_LG_APPS);
      setInputs(DEFAULT_DEMO_INPUTS);
    } else {
      setStatus('disconnected');
      setStatusMessage('Select a TV to connect');
    }
  }, []);

  const connectActiveTV = useCallback(
    (overrideProfile?: TVProfile) => {
      const target = overrideProfile ?? activeTV;
      if (!target) return;
      userDisconnectedRef.current = false;
      setDemoMode(false);
      clientRef.current?.connect(target);
    },
    [activeTV]
  );

  const disconnectTV = useCallback(() => {
    userDisconnectedRef.current = true;
    clientRef.current?.disconnect();
    setDemoMode(false);
    setStatus('disconnected');
    setStatusMessage('Disconnected');
  }, []);

  const selectTV = useCallback(
    (id: string) => {
      setActiveTVId(id);
      void saveActiveTVId(id);
      if (!demoMode) {
        const target = tvs.find((t) => t.id === id);
        if (target) {
          clientRef.current?.connect(target);
        }
      }
    },
    [demoMode, tvs]
  );

  const addTV = useCallback((tv: Omit<TVProfile, 'id'>) => {
    const newTV: TVProfile = {
      ...tv,
      id: `tv_${Date.now()}`,
    };
    setTvs((prev) => {
      const updated = [...prev, newTV];
      void saveTVs(updated);
      return updated;
    });
    setActiveTVId(newTV.id);
    void saveActiveTVId(newTV.id);
  }, []);

  const connectDiscoveredTV = useCallback(
    (discovered: Omit<TVProfile, 'id'>) => {
      userDisconnectedRef.current = false;
      const existing = tvs.find((t) => t.ip.trim() === discovered.ip.trim());
      if (existing) {
        const updated: TVProfile = {
          ...existing,
          name: discovered.name || existing.name,
          port: discovered.port,
          secure: discovered.secure,
          bridgeUrl: undefined,
        };
        setTvs((prev) => {
          const next = prev.map((t) => (t.id === existing.id ? updated : t));
          void saveTVs(next);
          return next;
        });
        setActiveTVId(existing.id);
        void saveActiveTVId(existing.id);
        setDemoMode(false);
        clientRef.current?.connect(updated);
        return;
      }

      const newTV: TVProfile = {
        ...discovered,
        id: `tv_${Date.now()}`,
        bridgeUrl: undefined,
      };
      setTvs((prev) => {
        const filtered = prev.filter((t) => t.id !== 'living-room-lg');
        const next = [...filtered, newTV];
        void saveTVs(next);
        return next;
      });
      setActiveTVId(newTV.id);
      void saveActiveTVId(newTV.id);
      setDemoMode(false);
      clientRef.current?.connect(newTV);
    },
    [tvs]
  );

  const updateTV = useCallback((tv: TVProfile) => {
    setTvs((prev) => {
      const updated = prev.map((item) => (item.id === tv.id ? tv : item));
      void saveTVs(updated);
      return updated;
    });
  }, []);

  const deleteTV = useCallback((id: string) => {
    setTvs((prev) => {
      const next = prev.filter((item) => item.id !== id);
      void saveTVs(next);
      setActiveTVId((curr) => (curr === id ? next[0]?.id ?? '' : curr));
      return next;
    });
  }, []);

  const clearPairingKey = useCallback((id: string) => {
    setTvs((prev) => {
      const updated = prev.map((item) =>
        item.id === id ? { ...item, clientKey: undefined } : item
      );
      void saveTVs(updated);
      return updated;
    });
  }, []);

  const clearLogs = useCallback(() => {
    setConnectionLogs([]);
  }, []);

  const refreshAppsAndInputs = useCallback(async () => {
    if (demoMode) {
      setApps(POPULAR_LG_APPS);
      setInputs(DEFAULT_DEMO_INPUTS);
      setLastAction('Refreshed demo apps & inputs');
      return;
    }
    const client = clientRef.current;
    if (!client?.isConnected()) return;

    const [appsRes, inputsRes] = await Promise.allSettled([
      client.listApps(),
      client.listInputs(),
    ]);

    if (appsRes.status === 'fulfilled' && appsRes.value.length > 0) {
      const sorted = [...appsRes.value].sort((a, b) => {
        const pa = getAppBrandInfo(a.id, a.title).priority;
        const pb = getAppBrandInfo(b.id, b.title).priority;
        if (pa !== pb) return pa - pb;
        return a.title.localeCompare(b.title);
      });
      setApps(sorted);
    }

    if (inputsRes.status === 'fulfilled' && inputsRes.value.length > 0) {
      setInputs(inputsRes.value);
    }
  }, [demoMode, setLastAction]);

  // Refresh apps & inputs automatically once connected
  useEffect(() => {
    if (status === 'connected') {
      void refreshAppsAndInputs();
    }
  }, [status, refreshAppsAndInputs]);

  const runLiveCommand = useCallback(
    (actionLabel: string, fn: (client: LGWebOSClient) => Promise<unknown> | void) => {
      triggerHaptic('light');
      setLastAction(actionLabel);
      if (demoMode) return;
      const client = clientRef.current;
      if (!client?.isConnected()) {
        setStatusMessage('Not connected · Enable Demo Mode or connect to your TV');
        return;
      }
      try {
        const result = fn(client);
        if (result && typeof (result as Promise<unknown>).catch === 'function') {
          (result as Promise<unknown>).catch((err) => {
            setLastAction(err instanceof Error ? err.message : 'Command failed');
          });
        }
      } catch {
        setLastAction('Command failed');
      }
    },
    [demoMode, setLastAction]
  );

  const sendButton = useCallback(
    (button: PointerButton) => {
      runLiveCommand(`Button: ${button}`, (client) => {
        client.sendPointerButton(button);
      });
    },
    [runLiveCommand]
  );

  const moveCursor = useCallback(
    (dx: number, dy: number) => {
      if (demoMode) {
        setLastAction(`Cursor (${Math.round(dx)}, ${Math.round(dy)})`);
        return;
      }
      clientRef.current?.sendPointerMove(dx, dy);
    },
    [demoMode, setLastAction]
  );

  const clickCursor = useCallback(() => {
    runLiveCommand('Magic Cursor Click', (client) => {
      client.sendPointerClick();
    });
  }, [runLiveCommand]);

  const scrollCursor = useCallback(
    (dx: number, dy: number) => {
      if (demoMode) {
        setLastAction(dy > 0 ? 'Scroll Down' : 'Scroll Up');
        return;
      }
      clientRef.current?.sendPointerScroll(dx, dy);
    },
    [demoMode, setLastAction]
  );

  const volumeUp = useCallback(() => {
    if (demoMode) {
      setTvState((prev) => ({
        ...prev,
        muted: false,
        volume: Math.min(100, prev.volume + 1),
      }));
    }
    runLiveCommand('Volume +', (client) => client.volumeUp());
  }, [demoMode, runLiveCommand]);

  const volumeDown = useCallback(() => {
    if (demoMode) {
      setTvState((prev) => ({
        ...prev,
        muted: false,
        volume: Math.max(0, prev.volume - 1),
      }));
    }
    runLiveCommand('Volume -', (client) => client.volumeDown());
  }, [demoMode, runLiveCommand]);

  const toggleMute = useCallback(() => {
    const nextMute = !tvState.muted;
    if (demoMode) {
      setTvState((prev) => ({ ...prev, muted: nextMute }));
    }
    runLiveCommand(nextMute ? 'Muted' : 'Unmuted', (client) => client.setMute(nextMute));
  }, [demoMode, runLiveCommand, tvState.muted]);

  const channelUp = useCallback(() => {
    setTvState((prev) => {
      const next = (parseInt(prev.channelNumber, 10) || 1) + 1;
      return { ...prev, channelNumber: String(next), channelName: `Channel ${next}` };
    });
    runLiveCommand('Channel +', (client) => client.channelUp());
  }, [runLiveCommand]);

  const channelDown = useCallback(() => {
    setTvState((prev) => {
      const next = Math.max(1, (parseInt(prev.channelNumber, 10) || 2) - 1);
      return { ...prev, channelNumber: String(next), channelName: `Channel ${next}` };
    });
    runLiveCommand('Channel -', (client) => client.channelDown());
  }, [runLiveCommand]);

  const mediaPlay = useCallback(
    () => runLiveCommand('Play', (client) => client.play()),
    [runLiveCommand]
  );
  const mediaPause = useCallback(
    () => runLiveCommand('Pause', (client) => client.pause()),
    [runLiveCommand]
  );
  const mediaStop = useCallback(
    () => runLiveCommand('Stop', (client) => client.stop()),
    [runLiveCommand]
  );
  const mediaRewind = useCallback(
    () => runLiveCommand('Rewind', (client) => client.rewind()),
    [runLiveCommand]
  );
  const mediaFastForward = useCallback(
    () => runLiveCommand('Fast Forward', (client) => client.fastForward()),
    [runLiveCommand]
  );

  const powerOff = useCallback(() => {
    triggerHaptic('heavy');
    if (demoMode) {
      setTvState((prev) => ({
        ...prev,
        powerOn: !prev.powerOn,
        lastAction: prev.powerOn ? 'Power Off sent' : 'Simulated Wake-on-LAN',
      }));
      return;
    }
    runLiveCommand('Power Off', (client) => client.turnOff());
  }, [demoMode, runLiveCommand]);

  const launchApp = useCallback(
    (app: WebOSApp) => {
      setTvState((prev) => ({
        ...prev,
        activeAppId: app.id,
        activeAppName: app.title,
      }));
      runLiveCommand(`Launched ${app.title}`, (client) => client.launchApp(app.id));
    },
    [runLiveCommand]
  );

  const switchInput = useCallback(
    (input: WebOSInput) => {
      setTvState((prev) => ({
        ...prev,
        activeInputId: input.id,
        activeAppName: input.label,
      }));
      runLiveCommand(`Switched to ${input.label}`, (client) => client.switchInput(input.id));
    },
    [runLiveCommand]
  );

  const sendText = useCallback(
    (text: string) => {
      runLiveCommand(`Typed "${text}"`, (client) => client.insertText(text));
    },
    [runLiveCommand]
  );

  const playYouTubeLink = useCallback(
    (urlOrId: string): boolean => {
      const videoId = extractYouTubeVideoId(urlOrId);
      if (!videoId) return false;
      setTvState((prev) => ({
        ...prev,
        activeAppId: 'youtube.leanback.v4',
        activeAppName: 'YouTube',
      }));
      runLiveCommand(`Playing YouTube (${videoId})`, (client) => client.playYouTubeVideo(videoId));
      return true;
    },
    [runLiveCommand]
  );

  const sendEnter = useCallback(
    () => runLiveCommand('Enter Key', (client) => client.sendEnterKey()),
    [runLiveCommand]
  );

  const sendBackspace = useCallback(
    () => runLiveCommand('Backspace', (client) => client.deleteCharacters(1)),
    [runLiveCommand]
  );

  const sendToast = useCallback(
    (message: string) => {
      runLiveCommand(`TV Toast: "${message}"`, (client) => client.createToast(message));
    },
    [runLiveCommand]
  );

  const value = useMemo<RemoteContextValue>(
    () => ({
      tvs,
      activeTV,
      status,
      statusMessage,
      demoMode,
      tvState,
      apps,
      inputs,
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
      refreshAppsAndInputs,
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
      launchApp,
      switchInput,
      sendText,
      playYouTubeLink,
      sendEnter,
      sendBackspace,
      sendToast,
    }),
    [
      tvs,
      activeTV,
      status,
      statusMessage,
      demoMode,
      tvState,
      apps,
      inputs,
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
      refreshAppsAndInputs,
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
      launchApp,
      switchInput,
      sendText,
      playYouTubeLink,
      sendEnter,
      sendBackspace,
      sendToast,
    ]
  );

  return <RemoteContext.Provider value={value}>{children}</RemoteContext.Provider>;
};

export function useRemote(): RemoteContextValue {
  const ctx = useContext(RemoteContext);
  if (!ctx) {
    throw new Error('useRemote must be used inside RemoteProvider');
  }
  return ctx;
}
