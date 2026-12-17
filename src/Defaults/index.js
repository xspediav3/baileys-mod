/**
 * Nulxzy default configuration.
 *
 * This file contains Nulxzy-owned, non-secret defaults. The WhatsApp
 * connection and protocol implementation are provided by Baileys.
 */
import { Browsers } from '@whiskeysockets/baileys';

export const LIBRARY_NAME = 'xspedia';
export const LIBRARY_VERSION = '1.0.1';
export const DEFAULT_NEWSLETTER_JID = '120363422725942315@newsletter';
export const NULXZY_CREDIT = 'Xspedia X Baileys';
export const DEFAULT_SESSION_DIR = process.env.NULXZY_SESSION_DIR || './session';
export const DEFAULT_RECONNECT_DELAY_MS = 2000;
export const DEFAULT_CONNECTION_CONFIG = Object.freeze({
  browser: Browsers.ubuntu('Chrome'),
  markOnlineOnConnect: false,
  syncFullHistory: false,
  printQRInTerminal: false,
  connectTimeoutMs: 60_000,
  keepAliveIntervalMs: 20_000,
  defaultQueryTimeoutMs: 60_000,
  retryRequestDelayMs: 250,
  maxMsgRetryCount: 3,
  emitOwnEvents: true
});

export const DEFAULT_CLI_CONFIG = Object.freeze({
  sessionDir: DEFAULT_SESSION_DIR,
  reconnectDelayMs: DEFAULT_RECONNECT_DELAY_MS,
  askForPairingNumber: true
});

export const MEDIA_TYPES = Object.freeze([
  'image', 'video', 'audio', 'document', 'sticker'
]);

export const TimeMs = Object.freeze({
  Second: 1000,
  Minute: 60 * 1000,
  Hour: 60 * 60 * 1000,
  Day: 24 * 60 * 60 * 1000
});

export default DEFAULT_CONNECTION_CONFIG;
