export type ConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'pairing'
  | 'connected'
  | 'demo'
  | 'error';

export interface TVProfile {
  id: string;
  name: string;
  ip: string;
  port: number;
  secure: boolean;
  bridgeUrl?: string;
  macAddress?: string;
  clientKey?: string;
  lastConnectedAt?: string;
}

export interface WebOSApp {
  id: string;
  title: string;
  iconColor?: string;
  category?: string;
}

export interface WebOSInput {
  id: string;
  label: string;
  appId: string;
  connected: boolean;
  icon?: string;
}

export interface TVState {
  volume: number;
  muted: boolean;
  channelNumber: string;
  channelName: string;
  activeAppId: string;
  activeAppName: string;
  activeInputId: string;
  powerOn: boolean;
  lastAction: string;
}

export type PointerButton =
  | 'UP'
  | 'DOWN'
  | 'LEFT'
  | 'RIGHT'
  | 'ENTER'
  | 'BACK'
  | 'HOME'
  | 'EXIT'
  | 'MENU'
  | 'INFO'
  | 'LIST'
  | 'DASH'
  | 'RED'
  | 'GREEN'
  | 'YELLOW'
  | 'BLUE'
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | 'VOLUMEUP'
  | 'VOLUMEDOWN'
  | 'MUTE'
  | 'CHANNELUP'
  | 'CHANNELDOWN'
  | 'PLAY'
  | 'PAUSE'
  | 'STOP'
  | 'REWIND'
  | 'FASTFORWARD';

export interface SSAPMessage {
  id?: string;
  type: 'register' | 'registered' | 'request' | 'response' | 'subscribe' | 'error';
  uri?: string;
  payload?: Record<string, unknown>;
  error?: string;
}
