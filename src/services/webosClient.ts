import {
  ConnectionStatus,
  PointerButton,
  SSAPMessage,
  TVProfile,
  WebOSApp,
  WebOSInput,
} from '../types/webos';
import {
  buildBridgedUrl,
  buildRegisterMessage,
  buildRequestMessage,
  buildSubscribeMessage,
  buildWebOSUrl,
  encodePointerButton,
  encodePointerClick,
  encodePointerMove,
  encodePointerScroll,
  normalizeVolumePayload,
  parseSSAPMessage,
  SSAP_URIS,
} from './webosProtocol';

interface PendingRequest {
  resolve: (payload: Record<string, unknown>) => void;
  reject: (err: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

export interface WebOSClientCallbacks {
  onStatusChange: (status: ConnectionStatus, message?: string) => void;
  onClientKeyReceived: (tvId: string, clientKey: string) => void;
  onVolumeInfo?: (volume: number, muted: boolean) => void;
  onChannelInfo?: (channelNumber: string, channelName: string) => void;
  onForegroundApp?: (appId: string) => void;
  onLog?: (entry: string) => void;
}

const REQUEST_TIMEOUT_MS = 8000;
const CONNECT_TIMEOUT_MS = 7000;
const KEEPALIVE_INTERVAL_MS = 20000;
const RECONNECT_DELAY_MS = 2500;

export class LGWebOSClient {
  private ws: WebSocket | null = null;
  private pointerWs: WebSocket | null = null;
  private activeProfile: TVProfile | null = null;
  private messageCounter = 1;
  private registerMsgId: string | null = null;
  private connectTimer: ReturnType<typeof setTimeout> | null = null;
  private keepaliveTimer: ReturnType<typeof setInterval> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingRequests = new Map<string, PendingRequest>();
  private callbacks: WebOSClientCallbacks;
  private pointerReady = false;
  private openedOnce = false;
  private fallbackTried = false;
  private manualDisconnect = false;
  private volumeSubId: string | null = null;
  private appSubId: string | null = null;

  constructor(callbacks: WebOSClientCallbacks) {
    this.callbacks = callbacks;
  }

  private log(entry: string): void {
    const time = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    this.callbacks.onLog?.(`[${time}] ${entry}`);
  }

  public isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  public isConnecting(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.CONNECTING;
  }

  public ensureConnected(profile: TVProfile): void {
    if (this.manualDisconnect) return;
    if (this.isConnected() || this.isConnecting()) return;
    this.connect(profile);
  }

  public connect(profile: TVProfile, isFallback = false): void {
    this.clearReconnectTimer();
    this.cleanupSockets();
    this.manualDisconnect = false;
    this.activeProfile = profile;
    this.openedOnce = false;
    this.fallbackTried = isFallback;
    const directUrl = buildWebOSUrl(profile);
    const url = buildBridgedUrl(directUrl, profile.bridgeUrl);

    this.log(
      profile.bridgeUrl
        ? `Opening via Bridge -> ${directUrl}`
        : `Opening WebSocket -> ${directUrl}`
    );
    this.callbacks.onStatusChange('connecting', `Connecting to ${profile.name}...`);

    const tryAlternatePort = (): boolean => {
      if (this.fallbackTried || this.openedOnce || profile.bridgeUrl) return false;
      const altSecure = !profile.secure;
      const altPort = altSecure ? 3001 : 3000;
      const altProfile: TVProfile = {
        ...profile,
        secure: altSecure,
        port: altPort,
      };
      this.log(`Retrying automatically on ${altSecure ? 'wss' : 'ws'}://${profile.ip}:${altPort}...`);
      this.connect(altProfile, true);
      return true;
    };

    try {
      const socket = new WebSocket(url);
      this.ws = socket;

      this.connectTimer = setTimeout(() => {
        if (this.ws !== socket || socket.readyState === WebSocket.OPEN) return;
        this.log(`Connection timed out after ${CONNECT_TIMEOUT_MS / 1000}s on ${directUrl}`);
        this.cleanupSockets();
        if (tryAlternatePort()) return;
        this.callbacks.onStatusChange(
          'error',
          `Could not reach ${profile.name}. Make sure your phone and TV are on the same Wi-Fi.`
        );
        this.scheduleReconnect();
      }, CONNECT_TIMEOUT_MS);

      socket.onopen = () => {
        if (this.ws !== socket) return;
        this.openedOnce = true;
        this.clearConnectTimer();
        const regId = this.nextId('reg');
        this.registerMsgId = regId;
        const registerMsg = buildRegisterMessage(regId, profile.clientKey);
        this.log(
          `Socket open. Sending register (${profile.clientKey ? 'with saved key' : 'new PROMPT pairing'})`
        );
        this.callbacks.onStatusChange(
          'pairing',
          profile.clientKey
            ? 'Reconnecting to TV...'
            : 'Accept the pairing prompt on your LG TV screen'
        );
        socket.send(JSON.stringify(registerMsg));
      };

      socket.onmessage = (event) => {
        if (this.ws !== socket) return;
        const data = typeof event.data === 'string' ? event.data : '';
        const msg = parseSSAPMessage(data);
        if (!msg) {
          this.log(`Unparsed TV message: ${data.slice(0, 120)}`);
          return;
        }
        this.handleMessage(msg);
      };

      socket.onerror = (event) => {
        if (this.ws !== socket) return;
        this.clearConnectTimer();
        const maybeErr = event as unknown as { message?: unknown };
        const detail =
          typeof maybeErr?.message === 'string'
            ? maybeErr.message
            : 'WebSocket network/TLS error';
        this.log(`Socket error: ${detail}`);
        if (tryAlternatePort()) return;
        this.callbacks.onStatusChange(
          'error',
          `Reconnecting to ${profile.name}...`
        );
      };

      socket.onclose = (event) => {
        if (this.ws !== socket) return;
        this.clearConnectTimer();
        const reason = event?.reason ? ` (${event.reason})` : '';
        this.log(`Socket closed: code ${event?.code ?? '?'}${reason}`);
        this.cleanupSockets();
        if (!this.openedOnce && tryAlternatePort()) return;
        if (!this.manualDisconnect && this.activeProfile) {
          this.callbacks.onStatusChange('connecting', `Reconnecting to ${this.activeProfile.name}...`);
          this.scheduleReconnect();
        } else {
          this.callbacks.onStatusChange('disconnected', `Disconnected from ${profile.name}`);
        }
      };
    } catch (err) {
      this.clearConnectTimer();
      const reason = err instanceof Error ? err.message : 'Failed to open WebSocket';
      this.log(`Connect exception: ${reason}`);
      if (tryAlternatePort()) return;
      this.callbacks.onStatusChange('error', reason);
      this.scheduleReconnect();
    }
  }

  public disconnect(): void {
    this.manualDisconnect = true;
    this.clearReconnectTimer();
    this.cleanupSockets();
    this.activeProfile = null;
  }

  private clearConnectTimer(): void {
    if (this.connectTimer) {
      clearTimeout(this.connectTimer);
      this.connectTimer = null;
    }
  }

  private clearKeepalive(): void {
    if (this.keepaliveTimer) {
      clearInterval(this.keepaliveTimer);
      this.keepaliveTimer = null;
    }
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private startKeepalive(): void {
    this.clearKeepalive();
    this.keepaliveTimer = setInterval(() => {
      if (!this.isConnected()) {
        this.clearKeepalive();
        return;
      }
      // Lightweight ping keeps the LG TV WebSocket alive and volume synced
      void this.syncVolume();
    }, KEEPALIVE_INTERVAL_MS);
  }

  private scheduleReconnect(): void {
    if (this.manualDisconnect || !this.activeProfile) return;
    // Only auto-reconnect silently if we already have a pairing key (don't spam pairing popups)
    if (!this.activeProfile.clientKey && !this.openedOnce) return;
    this.clearReconnectTimer();
    const target = this.activeProfile;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.manualDisconnect || this.isConnected() || this.isConnecting()) return;
      this.log(`Auto-reconnecting to ${target.name}...`);
      this.connect(target);
    }, RECONNECT_DELAY_MS);
  }

  private cleanupSockets(): void {
    this.clearConnectTimer();
    this.clearKeepalive();
    this.registerMsgId = null;
    this.volumeSubId = null;
    this.appSubId = null;
    this.pointerReady = false;
    if (this.pointerWs) {
      try {
        this.pointerWs.close();
      } catch {
        // Ignore close errors
      }
      this.pointerWs = null;
    }
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // Ignore close errors
      }
      this.ws = null;
    }
    for (const [, pending] of this.pendingRequests) {
      clearTimeout(pending.timer);
      pending.reject(new Error('Disconnected from TV'));
    }
    this.pendingRequests.clear();
  }

  private nextId(prefix = 'cmd'): string {
    this.messageCounter += 1;
    return `${prefix}_${this.messageCounter}`;
  }

  private subscribe(uri: string): string | null {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return null;
    const id = this.nextId('sub');
    const frame = buildSubscribeMessage(id, uri);
    this.ws.send(JSON.stringify(frame));
    return id;
  }

  private handleMessage(msg: SSAPMessage): void {
    if (msg.type === 'registered') {
      this.registerMsgId = null;
      const clientKey =
        msg.payload && typeof msg.payload['client-key'] === 'string'
          ? (msg.payload['client-key'] as string)
          : undefined;

      this.log(`Paired & registered!${clientKey ? ' (client-key saved)' : ''}`);

      if (clientKey && this.activeProfile) {
        this.activeProfile = { ...this.activeProfile, clientKey };
        this.callbacks.onClientKeyReceived(this.activeProfile.id, clientKey);
      }

      this.callbacks.onStatusChange('connected', `Connected to ${this.activeProfile?.name ?? 'LG TV'}`);
      this.startKeepalive();
      void this.initPointerSocket();
      void this.refreshInitialTVState();
      return;
    }

    if (msg.type === 'response' && msg.id && msg.id === this.registerMsgId) {
      const pairingType = msg.payload?.pairingType;
      this.log(`TV waiting for confirmation (${String(pairingType ?? 'PROMPT')})`);
      this.callbacks.onStatusChange(
        'pairing',
        'Accept the pairing prompt on your LG TV screen'
      );
      return;
    }

    if (msg.type === 'error' && msg.id && msg.id === this.registerMsgId) {
      const errText = msg.error || 'Pairing rejected by TV';
      this.log(`Pairing error from TV: ${errText}`);
      this.callbacks.onStatusChange('error', `TV rejected pairing: ${errText}`);
      return;
    }

    // Live volume subscription updates from TV
    if (msg.type === 'response' && msg.id && msg.id === this.volumeSubId) {
      const parsed = normalizeVolumePayload(msg.payload);
      if (parsed) {
        this.callbacks.onVolumeInfo?.(parsed.volume, parsed.muted);
      }
      return;
    }

    // Live foreground app subscription updates from TV
    if (msg.type === 'response' && msg.id && msg.id === this.appSubId) {
      if (typeof msg.payload?.appId === 'string') {
        this.callbacks.onForegroundApp?.(msg.payload.appId);
      }
      return;
    }

    if (msg.type === 'response' && msg.id && this.pendingRequests.has(msg.id)) {
      const pending = this.pendingRequests.get(msg.id)!;
      clearTimeout(pending.timer);
      this.pendingRequests.delete(msg.id);
      pending.resolve(msg.payload ?? {});
      return;
    }

    if (msg.type === 'error') {
      const errText = msg.error || 'TV returned an error';
      this.log(`TV error (${msg.id ?? 'no-id'}): ${errText}`);
      if (msg.id && this.pendingRequests.has(msg.id)) {
        const pending = this.pendingRequests.get(msg.id)!;
        clearTimeout(pending.timer);
        this.pendingRequests.delete(msg.id);
        pending.reject(new Error(errText));
      }
    }
  }

  public sendRequest(
    uri: string,
    payload?: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        reject(new Error('Not connected to TV'));
        return;
      }

      const id = this.nextId();
      const frame = buildRequestMessage(id, uri, payload);
      const timer = setTimeout(() => {
        this.pendingRequests.delete(id);
        reject(new Error(`Request timed out: ${uri}`));
      }, REQUEST_TIMEOUT_MS);

      this.pendingRequests.set(id, { resolve, reject, timer });
      this.ws.send(JSON.stringify(frame));
    });
  }

  private async initPointerSocket(): Promise<void> {
    try {
      const res = await this.sendRequest(SSAP_URIS.GET_POINTER_SOCKET);
      const socketPath = typeof res.socketPath === 'string' ? res.socketPath : null;
      if (!socketPath) return;

      const pointerUrl = buildBridgedUrl(socketPath, this.activeProfile?.bridgeUrl);
      const ptr = new WebSocket(pointerUrl);
      this.pointerWs = ptr;
      ptr.onopen = () => {
        if (this.pointerWs === ptr) {
          this.pointerReady = true;
          this.log('Pointer input socket ready (D-Pad & Magic Trackpad enabled)');
        }
      };
      ptr.onclose = () => {
        if (this.pointerWs === ptr) {
          this.pointerReady = false;
          this.pointerWs = null;
        }
      };
      ptr.onerror = () => {
        if (this.pointerWs === ptr) {
          this.pointerReady = false;
        }
      };
    } catch (err) {
      this.log(
        `Pointer socket unavailable: ${err instanceof Error ? err.message : 'permission denied'}`
      );
    }
  }

  private async refreshInitialTVState(): Promise<void> {
    // Subscribe to real-time volume and foreground app changes from the TV
    this.volumeSubId = this.subscribe(SSAP_URIS.GET_VOLUME);
    this.appSubId = this.subscribe(SSAP_URIS.GET_FOREGROUND_APP);

    // Also do an immediate one-shot volume fetch in case subscription is delayed
    void this.syncVolume();

    try {
      const ch = await this.sendRequest(SSAP_URIS.GET_CURRENT_CHANNEL);
      if (typeof ch.channelNumber === 'string' || typeof ch.channelName === 'string') {
        this.callbacks.onChannelInfo?.(
          String(ch.channelNumber ?? '1'),
          String(ch.channelName ?? 'Live TV')
        );
      }
    } catch {
      // Ignore
    }
  }

  public async syncVolume(): Promise<void> {
    try {
      const res = await this.sendRequest(SSAP_URIS.GET_VOLUME);
      const parsed = normalizeVolumePayload(res);
      if (parsed) {
        this.callbacks.onVolumeInfo?.(parsed.volume, parsed.muted);
      }
    } catch {
      // Ignore if TV denies or doesn't support volume query
    }
  }

  public sendPointerButton(button: PointerButton): boolean {
    if (this.pointerWs && this.pointerReady && this.pointerWs.readyState === WebSocket.OPEN) {
      this.pointerWs.send(encodePointerButton(button));
      return true;
    }
    if (this.isConnected()) {
      void this.initPointerSocket();
    }
    return false;
  }

  public sendPointerMove(dx: number, dy: number): boolean {
    if (this.pointerWs && this.pointerReady && this.pointerWs.readyState === WebSocket.OPEN) {
      this.pointerWs.send(encodePointerMove(dx, dy, false));
      return true;
    }
    return false;
  }

  public sendPointerClick(): boolean {
    if (this.pointerWs && this.pointerReady && this.pointerWs.readyState === WebSocket.OPEN) {
      this.pointerWs.send(encodePointerClick());
      return true;
    }
    return false;
  }

  public sendPointerScroll(dx: number, dy: number): boolean {
    if (this.pointerWs && this.pointerReady && this.pointerWs.readyState === WebSocket.OPEN) {
      this.pointerWs.send(encodePointerScroll(dx, dy));
      return true;
    }
    return false;
  }

  // High-level SSAP Commands
  public volumeUp = async () => {
    await this.sendRequest(SSAP_URIS.VOLUME_UP);
    void this.syncVolume();
  };
  public volumeDown = async () => {
    await this.sendRequest(SSAP_URIS.VOLUME_DOWN);
    void this.syncVolume();
  };
  public setMute = async (mute: boolean) => {
    await this.sendRequest(SSAP_URIS.SET_MUTE, { mute });
    void this.syncVolume();
  };
  public setVolume = (volume: number) =>
    this.sendRequest(SSAP_URIS.SET_VOLUME, { volume: Math.max(0, Math.min(100, Math.round(volume))) });

  public channelUp = () => this.sendRequest(SSAP_URIS.CHANNEL_UP);
  public channelDown = () => this.sendRequest(SSAP_URIS.CHANNEL_DOWN);

  public play = () => this.sendRequest(SSAP_URIS.MEDIA_PLAY);
  public pause = () => this.sendRequest(SSAP_URIS.MEDIA_PAUSE);
  public stop = () => this.sendRequest(SSAP_URIS.MEDIA_STOP);
  public rewind = () => this.sendRequest(SSAP_URIS.MEDIA_REWIND);
  public fastForward = () => this.sendRequest(SSAP_URIS.MEDIA_FAST_FORWARD);

  public turnOff = () => this.sendRequest(SSAP_URIS.POWER_OFF);
  public createToast = (message: string) =>
    this.sendRequest(SSAP_URIS.CREATE_TOAST, { message });

  public launchApp = async (id: string, params?: Record<string, unknown>) => {
    const payload = params ? { id, params } : { id };
    try {
      const res = await this.sendRequest(SSAP_URIS.LAUNCH_APP, payload);
      if (res && res.returnValue === false) {
        return await this.sendRequest(SSAP_URIS.LAUNCH_APP_MANAGER, payload);
      }
      return res;
    } catch {
      return await this.sendRequest(SSAP_URIS.LAUNCH_APP_MANAGER, payload);
    }
  };

  public playYouTubeVideo = (videoId: string) =>
    this.launchApp('youtube.leanback.v4', {
      contentTarget: `v=${videoId}`,
    });

  public insertText = (text: string, replace = 0) =>
    this.sendRequest(SSAP_URIS.IME_INSERT_TEXT, { text, replace });
  public sendEnterKey = () => this.sendRequest(SSAP_URIS.IME_SEND_ENTER);
  public deleteCharacters = (count = 1) =>
    this.sendRequest(SSAP_URIS.IME_DELETE_CHARS, { count });

  public async listApps(): Promise<WebOSApp[]> {
    const res = await this.sendRequest(SSAP_URIS.LIST_LAUNCH_POINTS);
    const points = Array.isArray(res.launchPoints) ? res.launchPoints : [];
    return points
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => ({
        id: String(item.id ?? ''),
        title: String(item.title ?? item.id ?? 'App'),
      }))
      .filter((app) => app.id.length > 0);
  }

  public async listInputs(): Promise<WebOSInput[]> {
    const res = await this.sendRequest(SSAP_URIS.GET_EXTERNAL_INPUTS);
    const devices = Array.isArray(res.devices) ? res.devices : [];
    return devices
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => ({
        id: String(item.id ?? ''),
        label: String(item.label ?? item.id ?? 'Input'),
        appId: String(item.appId ?? ''),
        connected: Boolean(item.connected),
      }))
      .filter((input) => input.id.length > 0);
  }

  public switchInput = (inputId: string) =>
    this.sendRequest(SSAP_URIS.SWITCH_INPUT, { inputId });
}
