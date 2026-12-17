import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import qrcode from 'qrcode-terminal';
import {
  makeNulxzySocket,
  useMultiFileAuthState,
  DisconnectReason,
  normalizePhoneNumber,
  isValidPhoneNumber
} from './index.js';
import {
  DEFAULT_CLI_CONFIG,
  NULXZY_CREDIT
} from './Defaults/index.js';

const rl = readline.createInterface({ input, output });
const sessionDir = DEFAULT_CLI_CONFIG.sessionDir;
let pairingNumber = normalizePhoneNumber(process.env.PAIRING_NUMBER || '');
let reconnectTimer;
let stopping = false;
let pairingRequested = false;

const CYAN = '\x1b[36m';
const RESET = '\x1b[0m';

console.log(CYAN + `
███╗   ██╗██╗   ██╗██╗     ██╗  ██╗███████╗██╗   ██╗
████╗  ██║██║   ██║██║     ╚██╗██╔╝╚══███╔╝╚██╗ ██╔╝
██╔██╗ ██║██║   ██║██║      ╚███╔╝   ███╔╝  ╚████╔╝
██║╚██╗██║██║   ██║██║      ██╔██╗  ███╔╝    ╚██╔╝
██║ ╚████║╚██████╔╝███████╗██╔╝ ██╗███████╗   ██║
╚═╝  ╚═══╝ ╚═════╝ ╚══════╝╚═╝  ╚═╝╚══════╝   ╚═╝

██████╗  █████╗ ██╗██╗     ███████╗██╗   ██╗███████╗
██╔══██╗██╔══██╗██║██║     ██╔════╝╚██╗ ██╔╝██╔════╝
██████╔╝███████║██║██║     █████╗   ╚████╔╝ ███████╗
██╔══██║██╔══██║██║██║     ██╔══╝    ╚██╔╝  ╚════██║
██████╔╝██║  ██║██║███████╗███████╗   ██║   ███████║
╚═════╝ ╚═╝  ╚═╝╚═╝╚══════╝╚══════╝   ╚═╝   ╚══════╝

              NULXZY BAILEYS
          WhatsApp Library Framework

          DEVELOPER : @nulxzy
          CREDIT    : ${NULXZY_CREDIT}
          STATUS    : INITIALIZING

====================================================
` + RESET);

async function getPairingNumber() {
  if (pairingNumber) return pairingNumber;
  console.log('\nNulxzy login');
  console.log('Masukkan nomor dengan kode negara, contoh: 628xxxxxxxxxx.');
  console.log('Kosongkan untuk login menggunakan QR.\n');
  pairingNumber = normalizePhoneNumber(await rl.question('Nomor WhatsApp: '));
  return pairingNumber;
}

async function start() {
  if (stopping) return;
  const { state, saveCreds } = await useMultiFileAuthState(sessionDir);
  const sock = makeNulxzySocket({ auth: state });
  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
    if (qr && !pairingNumber) {
      console.log('\nScan QR melalui WhatsApp > Perangkat tertaut > Tautkan perangkat:\n');
      qrcode.generate(qr, { small: true });
    }
    if (connection === 'connecting') console.log('[Nulxzy] Menghubungkan...');
    if (connection === 'open') {
      console.log('[Nulxzy] Terhubung. Session:', sessionDir);
      console.log('[Nulxzy] ' + NULXZY_CREDIT);
    }
    if (connection !== 'close' || stopping) return;

    const statusCode = lastDisconnect?.error?.output?.statusCode;
    console.log('[Nulxzy] Koneksi terputus:', statusCode ?? 'unknown');
    if (statusCode === DisconnectReason.loggedOut) {
      console.log('[Nulxzy] Session logout. Hapus folder session untuk login ulang.');
      stopping = true;
      return;
    }
    if (reconnectTimer) clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(() => {
      start().catch((error) => console.error('[Nulxzy] Reconnect gagal:', error));
    }, DEFAULT_CLI_CONFIG.reconnectDelayMs);
  });

  if (pairingNumber && !state.creds.registered && !pairingRequested) {
    if (!isValidPhoneNumber(pairingNumber)) {
      throw new Error('Nomor tidak valid. Gunakan 8–15 digit termasuk kode negara.');
    }
    pairingRequested = true;
    try {
      // wrapper di index.js menunggu handshake selesai sebelum mengirim request
      const code = await sock.requestPairingCode(pairingNumber);
      const pretty = code.match(/.{1,4}/g)?.join('-') ?? code;
      console.log('\n================================');
      console.log(' NULXZY PAIRING CODE:', pretty);
      console.log('================================');
      console.log('Buka WhatsApp > Perangkat tertaut > Tautkan perangkat >');
      console.log('"Tautkan dengan nomor telepon saja", lalu masukkan kode di atas.');
    } catch (error) {
      pairingRequested = false;
      console.error('[Nulxzy] Gagal meminta pairing code:', error?.message || error);
    }
  }

  sock.ev.on('messages.upsert', ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const message of messages) {
      const jid = message.key?.remoteJid;
      const text = message.message?.conversation
        ?? message.message?.extendedTextMessage?.text;
      if (jid && text) console.log(`[Pesan masuk] ${jid}: ${text}`);
    }
  });
}

async function main() {
  await getPairingNumber();
  rl.close();
  await start();
}

process.on('SIGINT', () => {
  stopping = true;
  if (reconnectTimer) clearTimeout(reconnectTimer);
  rl.close();
  process.exit(0);
});

main().catch((error) => {
  console.error('[Nulxzy] Startup error:', error?.message || error);
  stopping = true;
  rl.close();
  process.exitCode = 1;
});
