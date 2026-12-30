import { execFile } from 'node:child_process';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import http from 'node:http';
import { BlockList, isIPv4 } from 'node:net';
import { networkInterfaces } from 'node:os';
import { promisify } from 'node:util';

export type VpnNetwork = { address: string; prefix: number };

// Adapter aliases can be localized ("區域連線"). A private IP alone does not identify OpenVPN.
const discover = `
$ErrorActionPreference = 'Stop'
Get-NetAdapter | Where-Object { $_.Status -eq 'Up' -and
  ($_.InterfaceDescription -match 'OpenVPN' -or $_.Name -match 'OpenVPN') } |
  ForEach-Object { Get-NetIPAddress -InterfaceIndex $_.ifIndex -AddressFamily IPv4 -AddressState Preferred -ErrorAction SilentlyContinue } |
  Select-Object IPAddress,PrefixLength | ConvertTo-Json -Compress
`;

export function selectNetwork(output: string): VpnNetwork {
  const found = JSON.parse(output.trim() || '[]');
  const candidates = (Array.isArray(found) ? found : [found]).filter(item =>
    isIPv4(item?.IPAddress) && !/^(0\.|127\.|169\.254\.)/.test(item.IPAddress) &&
    Number.isInteger(item.PrefixLength) && item.PrefixLength > 0 && item.PrefixLength < 32);
  if (!candidates.length) throw new Error('找不到可共用的 OpenVPN IPv4 子網。請先連上 OpenVPN 再重新啟動。');
  if (candidates.length !== 1) throw new Error('找到多個 OpenVPN 位址。請只連上要分享的 VPN 再重新啟動。');
  return { address: candidates[0].IPAddress, prefix: candidates[0].PrefixLength };
}

export async function detectOpenVpn(): Promise<VpnNetwork> {
  if (process.platform !== 'win32') throw new Error('OpenVPN 分享啟動需要 Windows。');
  const { stdout } = await promisify(execFile)('powershell.exe',
    ['-NoProfile', '-NonInteractive', '-Command', discover], { windowsHide: true, timeout: 15000 })
    .catch(() => { throw new Error('無法讀取 Windows 網路介面。請確認 OpenVPN 連線和 PowerShell 權限。'); });
  return selectNetwork(stdout);
}

const sharedRoutes = new Set([
  'GET /', 'GET /index.html', 'GET /assets/ged-mark.svg',
  'GET /api/session', 'GET /api/history', 'POST /api/open', 'POST /api/save',
  'POST /api/templates', 'POST /api/templates/load'
]);

export function vpnListener(network: VpnNetwork, password: string, handle: http.RequestListener): http.RequestListener {
  const peers = new BlockList();
  peers.addSubnet(network.address, network.prefix, 'ipv4');
  const expected = Buffer.from('Basic ' + Buffer.from('ged:' + password).toString('base64'));
  return (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Referrer-Policy', 'no-referrer');
    const host = network.address + (req.socket.localPort === 80 ? '' : ':' + req.socket.localPort);
    const peer = req.socket.remoteAddress;
    if (!peer || !peers.check(peer, 'ipv4') || req.socket.localAddress !== network.address ||
        req.headers.host !== host || (req.headers.origin !== undefined && req.headers.origin !== 'http://' + host)) {
      res.writeHead(403).end();
      return;
    }
    const auth = Buffer.from(req.headers.authorization || '');
    if (auth.length !== expected.length || !timingSafeEqual(auth, expected)) {
      res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="GED OpenVPN"' }).end();
      return;
    }
    if (!sharedRoutes.has(req.method + ' ' + req.url?.split('?')[0])) {
      res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: '這項操作僅限主機使用。' }));
      return;
    }
    handle(req, res);
  };
}

export async function startOpenVpn(port: number, handle: http.RequestListener) {
  const network = await detectOpenVpn();
  const password = randomBytes(16).toString('base64url');
  const server = http.createServer(vpnListener(network, password, handle));
  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE' && port < 4190) {
      server.listen(++port, network.address);
      return;
    }
    console.error('OpenVPN 分享未啟動，僅供本機使用。無法監聽指定的 VPN 位址或連接埠。', err.code);
  });
  server.once('listening', () => {
    console.log('OpenVPN 分享網址  http://' + network.address + ':' + port + '/');
    console.log('帳號  ged    本次密碼  ' + password);
    console.log('僅分享給同一 VPN 子網且可讀寫所有上版檔與模板的同事。關閉此視窗即可停止分享。');
    // Do not leave the listener around for a future assignment of the same address.
    const check = setInterval(() => {
      const connected = Object.values(networkInterfaces()).some(items =>
        items?.some(item => item.cidr === network.address + '/' + network.prefix));
      if (!connected) {
        server.close();
        server.closeAllConnections();
        console.warn('VPN 位址已離線，分享已停止。請重新連線後再啟動分享。');
      }
    }, 5000);
    server.once('close', () => clearInterval(check));
  });
  server.listen(port, network.address);
}
