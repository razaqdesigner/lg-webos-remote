import {
  ConnectionStatus,
  PointerButton,
  SSAPMessage,
  TVProfile,
  WebOSApp,
  WebOSInput,
} from '../types/webos';
import {
  buildRegisterMessage,
  buildRequestMessage,
  buildWebOSUrl,
  encodePointerButton,
  encodePointerClick,
  encodePointerMove,
  encodePointerScroll,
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
}

const REQUEST_TIMEOUT_MS = 8000;

export class LGWebOSClient {
  private ws: WebSocket | null = null;
  private pointerWs: WebSocket | null = null;
  private activeProfile: TVProfile | null = null;
  private messageCounter = 1;
  private pendingRequests = new Map<string, PendingRequest>();
  private callbacks: WebOSClientCallbacks;
  private pointerReady = false;

  constructor(callbacks: WebOSClientCallbacks) {
    this.callbacks = callbacks;
  }

  public isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  public connect(profile: TVProfile): void {
    this.disconnect();
    this.activeProfile = profile;
    const url = buildWebOSUrl(profile);

    this.callbacks.onStatusChange('connecting', `Connecting to ${profile.ip}:${profile.port}...`);

    try {
      const socket = new WebSocket(url);
      this.ws = socket;

      socket.onopen = () => {
        if (this.ws !== socket) return;
        const regId = this.nextId('reg');
        const registerMsg = buildRegisterMessage(regId, profile.clientKey);
        this.callbacks.onStatusChange(
          'pairing',
          profile.clientKey
            ? 'Authenticating with saved key...'
            : 'Accept the pairing prompt on your LG TV screen'
        );
        socket.send(JSON.stringify(registerMsg));
      };

      socket.onmessage = (event) => {
        if (this.ws !== socket) return;
        const data = typeof event.data === 'string' ? event.data : '';
        const msg = parseSSAPMessage(data);
        if (!msg) return;
        this.handleMessage(msg);
      };

      socket.onerror = () => {
        if (this.ws !== socket) return;
        this.callbacks.onStatusChange(
          'error',
          `Could not reach ${profile.ip}:${profile.port}. Check TV Wi-Fi, IP address, and "LG Connect Apps" setting.`
        );
      };

      socket.onclose = () => {
        if (this.ws !== socket) return;
        this.cleanupSockets();
        this.callbacks.onStatusChange('disconnected', 'Disconnected from TV');
      };
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Failed to open WebSocket';
      this.callbacks.onStatusChange('error', reason);
    }
  }

  public disconnect(): void {
    this.cleanupSockets();
    this.activeProfile = null;
  }

  private cleanupSockets(): void {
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

  private handleMessage(msg: SSAPMessage): void {
    if (msg.type === 'registered') {
      const clientKey =
        msg.payload && typeof msg.payload['client-key'] === 'string'
          ? (msg.payload['client-key'] as string)
          : undefined;

      if (clientKey && this.activeProfile) {
        this.callbacks.onClientKeyReceived(this.activeProfile.id, clientKey);
      }

      this.callbacks.onStatusChange('connected', `Connected to ${this.activeProfile?.name ?? 'LG TV'}`);
      void this.initPointerSocket();
      void this.refreshInitialTVState();
      return;
    }

    if (msg.type === 'response' && msg.id && this.pendingRequests.has(msg.id)) {
      const pending = this.pendingRequests.get(msg.id)!;
      clearTimeout(pending.timer);
      this.pendingRequests.delete(msg.id);
      pending.resolve(msg.payload ?? {});
      return;
    }

    if (msg.type === 'error' && msg.id && this.pendingRequests.has(msg.id)) {
      const pending = this.pendingRequests.get(msg.id)!;
      clearTimeout(pending.timer);
      this.pendingRequests.delete(msg.id);
      pending.reject(new Error(msg.error || 'TV returned an error'));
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

      const ptr = new WebSocket(socketPath);
      this.pointerWs = ptr;
      ptr.onopen = () => {
        if (this.pointerWs === ptr) {
          this.pointerReady = true;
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
    } catch {
      // Pointer socket is optional fallback; SSAP requests still work
    }
  }

  private async refreshInitialTVState(): Promise<void> {
    try {
      const vol = await this.sendRequest(SSAP_URIS.GET_VOLUME);
      if (typeof vol.volume === 'number' || typeof vol.muted === 'boolean') {
        this.callbacks.onVolumeInfo?.(
          typeof vol.volume === 'number' ? vol.volume : 15,
          Boolean(vol.muted)
        );
      }
    } catch {
      // Ignore if TV denies or doesn't support volume query
    }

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

    try {
      const app = await this.sendRequest(SSAP_URIS.GET_FOREGROUND_APP);
      if (typeof app.appId === 'string') {
        this.callbacks.onForegroundApp?.(app.appId);
      }
    } catch {
      // Ignore
    }
  }

  public sendPointerButton(button: PointerButton): boolean {
    if (this.pointerWs && this.pointerReady && this.pointerWs.readyState === WebSocket.OPEN) {
      this.pointerWs.send(encodePointerButton(button));
      return true;
    }
    // Re-init pointer socket opportunistically for next press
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
  public volumeUp = () => this.sendRequest(SSAP_URIS.VOLUME_UP);
  public volumeDown = () => this.sendRequest(SSAP_URIS.VOLUME_DOWN);
  public setMute = (mute: boolean) => this.sendRequest(SSAP_URIS.SET_MUTE, { mute });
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

  public launchApp = (id: string) => this.sendRequest(SSAP_URIS.LAUNCH_APP, { id });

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
