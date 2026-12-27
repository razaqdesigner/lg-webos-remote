import type { PointerButton, SSAPMessage, TVProfile } from '../types/webos';

export const LG_WEBOS_PERMISSIONS = [
  'LAUNCH',
  'LAUNCH_WEBAPP',
  'APP_TO_APP',
  'CLOSE',
  'TEST_OPEN',
  'TEST_PROTECTED',
  'CONTROL_AUDIO',
  'CONTROL_DISPLAY',
  'CONTROL_INPUT_JOYSTICK',
  'CONTROL_INPUT_MEDIA_RECORDING',
  'CONTROL_INPUT_MEDIA_PLAYBACK',
  'CONTROL_INPUT_TV',
  'CONTROL_POWER',
  'READ_APP_STATUS',
  'READ_CURRENT_CHANNEL',
  'READ_INPUT_DEVICE_LIST',
  'READ_NETWORK_STATE',
  'READ_RUNNING_APPS',
  'READ_TV_CHANNEL_LIST',
  'WRITE_NOTIFICATION_TOAST',
  'READ_POWER_STATE',
  'READ_COUNTRY_INFO',
  'READ_INSTALLED_APPS',
  'CONTROL_MOUSE_AND_KEYBOARD',
] as const;

export const SSAP_URIS = {
  VOLUME_UP: 'ssap://audio/volumeUp',
  VOLUME_DOWN: 'ssap://audio/volumeDown',
  GET_VOLUME: 'ssap://audio/getVolume',
  SET_VOLUME: 'ssap://audio/setVolume',
  SET_MUTE: 'ssap://audio/setMute',

  CHANNEL_UP: 'ssap://tv/channelUp',
  CHANNEL_DOWN: 'ssap://tv/channelDown',
  GET_CURRENT_CHANNEL: 'ssap://tv/getCurrentChannel',
  GET_EXTERNAL_INPUTS: 'ssap://tv/getExternalInputList',
  SWITCH_INPUT: 'ssap://tv/switchInput',

  MEDIA_PLAY: 'ssap://media.controls/play',
  MEDIA_PAUSE: 'ssap://media.controls/pause',
  MEDIA_STOP: 'ssap://media.controls/stop',
  MEDIA_REWIND: 'ssap://media.controls/rewind',
  MEDIA_FAST_FORWARD: 'ssap://media.controls/fastForward',

  POWER_OFF: 'ssap://system/turnOff',
  CREATE_TOAST: 'ssap://system.notifications/createToast',

  LIST_LAUNCH_POINTS: 'ssap://com.webos.applicationManager/listLaunchPoints',
  LAUNCH_APP: 'ssap://system.launcher/launch',
  LAUNCH_APP_MANAGER: 'ssap://com.webos.applicationManager/launch',
  GET_FOREGROUND_APP: 'ssap://com.webos.applicationManager/getForegroundAppInfo',

  GET_POINTER_SOCKET: 'ssap://com.webos.service.networkinput/getPointerInputSocket',

  IME_INSERT_TEXT: 'ssap://com.webos.service.ime/insertText',
  IME_SEND_ENTER: 'ssap://com.webos.service.ime/sendEnterKey',
  IME_DELETE_CHARS: 'ssap://com.webos.service.ime/deleteCharacters',
} as const;

/**
 * Build the WebSocket URL for an LG WebOS TV.
 */
export function buildWebOSUrl(profile: Pick<TVProfile, 'ip' | 'port' | 'secure'>): string {
  const protocol = profile.secure ? 'wss' : 'ws';
  const cleanIp = profile.ip.trim();
  const port = profile.port || (profile.secure ? 3001 : 3000);
  return `${protocol}://${cleanIp}:${port}`;
}

/**
 * Wrap a target WebOS WebSocket URL through an optional local PC bridge
 * (needed when LG webOS requires WSS on port 3001 with a self-signed cert).
 */
export function buildBridgedUrl(targetUrl: string, bridgeUrl?: string): string {
  const raw = bridgeUrl?.trim();
  if (!raw) return targetUrl;
  const normalized = /^wss?:\/\//i.test(raw) ? raw : `ws://${raw}`;
  const base = normalized.replace(/\/+$/, '');
  return `${base}/?target=${encodeURIComponent(targetUrl)}`;
}

/**
 * Build the SSAP pairing/registration handshake message.
 */
export function buildRegisterMessage(id: string, clientKey?: string): SSAPMessage {
  const payload: Record<string, unknown> = {
    forcePairing: false,
    pairingType: 'PROMPT',
    manifest: {
      manifestVersion: 1,
      appVersion: '1.1',
      permissions: [...LG_WEBOS_PERMISSIONS],
    },
  };

  if (clientKey && clientKey.trim().length > 0) {
    payload['client-key'] = clientKey.trim();
  }

  return {
    id,
    type: 'register',
    payload,
  };
}

/**
 * Build a standard SSAP command request frame.
 */
export function buildRequestMessage(
  id: string,
  uri: string,
  payload?: Record<string, unknown>
): SSAPMessage {
  return {
    id,
    type: 'request',
    uri,
    ...(payload ? { payload } : {}),
  };
}

/**
 * Build an SSAP subscribe frame (used for live TV volume & app state updates).
 */
export function buildSubscribeMessage(
  id: string,
  uri: string,
  payload?: Record<string, unknown>
): SSAPMessage {
  return {
    id,
    type: 'subscribe',
    uri,
    ...(payload ? { payload } : {}),
  };
}

/**
 * Normalize LG WebOS audio/getVolume responses across all webOS versions.
 * Modern webOS (6 / 22 / 23 / 24+) nests values inside payload.volumeStatus.{volume, muteStatus}.
 * Older webOS puts volume and muted at top level.
 */
export function normalizeVolumePayload(
  payload?: Record<string, unknown>
): { volume: number; muted: boolean } | null {
  if (!payload || typeof payload !== 'object') return null;

  const status = payload.volumeStatus as Record<string, unknown> | undefined;
  const rawVolume =
    typeof status?.volume === 'number'
      ? status.volume
      : typeof payload.volume === 'number'
        ? payload.volume
        : null;

  const rawMuted =
    typeof status?.muteStatus === 'boolean'
      ? status.muteStatus
      : typeof payload.muted === 'boolean'
        ? payload.muted
        : typeof payload.mute === 'boolean'
          ? payload.mute
          : false;

  if (rawVolume === null) return null;
  return {
    volume: Math.max(0, Math.min(100, Math.round(rawVolume))),
    muted: rawMuted,
  };
}

/**
 * Encode a button press for the LG WebOS Pointer Input Socket.
 */
export function encodePointerButton(button: PointerButton): string {
  return `type:button\nname:${button}\n\n`;
}

/**
 * Encode a cursor move delta for the LG WebOS Pointer Input Socket (Magic Remote trackpad).
 */
export function encodePointerMove(dx: number, dy: number, down = false): string {
  const roundedDx = Math.round(dx);
  const roundedDy = Math.round(dy);
  return `type:move\ndx:${roundedDx}\ndy:${roundedDy}\ndown:${down ? 1 : 0}\n\n`;
}

/**
 * Encode a click event for the LG WebOS Pointer Input Socket.
 */
export function encodePointerClick(): string {
  return 'type:click\n\n';
}

/**
 * Encode a scroll event for the LG WebOS Pointer Input Socket.
 */
export function encodePointerScroll(dx: number, dy: number): string {
  return `type:scroll\ndx:${Math.round(dx)}\ndy:${Math.round(dy)}\n\n`;
}

/**
 * Safely parse an incoming SSAP JSON message.
 */
export function parseSSAPMessage(raw: string): SSAPMessage | null {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && typeof parsed.type === 'string') {
      return parsed as SSAPMessage;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Basic IPv4 validation for user-entered TV IP addresses.
 */
export function isValidIPv4(ip: string): boolean {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return false;
  return parts.every((part) => {
    if (!/^\d{1,3}$/.test(part)) return false;
    const num = Number(part);
    return num >= 0 && num <= 255;
  });
}

/**
 * Extract an 11-character YouTube video ID from a URL or raw ID.
 */
export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  const patterns = [
    /[?&]v=([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/live\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
  ];

  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match?.[1]) return match[1];
  }

  return null;
}
