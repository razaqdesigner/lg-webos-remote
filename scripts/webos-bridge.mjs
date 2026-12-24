import http from 'node:http';
import os from 'node:os';
import { WebSocketServer, WebSocket } from 'ws';

const PORT = Number(process.env.BRIDGE_PORT || 3030);

function getLanIPs() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, service: 'lg-webos-bridge' }));
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('LG WebOS Local Bridge is running. Connect via WebSocket with ?target=wss://<TV_IP>:3001\n');
});

const wss = new WebSocketServer({ server });

wss.on('connection', (clientWs, req) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const target = url.searchParams.get('target');

  if (!target || (!target.startsWith('ws://') && !target.startsWith('wss://'))) {
    clientWs.close(1008, 'Missing or invalid target URL');
    return;
  }

  console.log(`[bridge] Client connected -> proxying to ${target}`);

  const tvWs = new WebSocket(target, {
    rejectUnauthorized: false,
    handshakeTimeout: 8000,
  });

  const pendingFromClient = [];

  tvWs.on('open', () => {
    console.log(`[bridge] Connected to TV: ${target}`);
    while (pendingFromClient.length > 0) {
      const msg = pendingFromClient.shift();
      if (tvWs.readyState === WebSocket.OPEN) {
        tvWs.send(msg);
      }
    }
  });

  tvWs.on('message', (data, isBinary) => {
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(isBinary ? data : data.toString());
    }
  });

  tvWs.on('error', (err) => {
    console.error(`[bridge] TV socket error (${target}): ${err.message}`);
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.close(1011, `TV error: ${err.message.slice(0, 80)}`);
    }
  });

  tvWs.on('close', (code, reason) => {
    console.log(`[bridge] TV socket closed (${target}): code=${code} ${reason?.toString() || ''}`);
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.close(1000, 'TV closed connection');
    }
  });

  clientWs.on('message', (data, isBinary) => {
    const payload = isBinary ? data : data.toString();
    if (tvWs.readyState === WebSocket.OPEN) {
      tvWs.send(payload);
    } else if (tvWs.readyState === WebSocket.CONNECTING) {
      pendingFromClient.push(payload);
    }
  });

  clientWs.on('close', () => {
    if (tvWs.readyState === WebSocket.OPEN || tvWs.readyState === WebSocket.CONNECTING) {
      tvWs.close();
    }
  });

  clientWs.on('error', () => {
    if (tvWs.readyState === WebSocket.OPEN || tvWs.readyState === WebSocket.CONNECTING) {
      tvWs.close();
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  const ips = getLanIPs();
  console.log('\n==================================================');
  console.log('  LG WebOS Local Bridge running (Port 3001 WSS)');
  console.log('==================================================');
  if (ips.length > 0) {
    for (const ip of ips) {
      console.log(`  Bridge Address:  ${ip}:${PORT}`);
    }
  } else {
    console.log(`  Bridge Address:  localhost:${PORT}`);
  }
  console.log('  Enter this address in the app -> TVs -> Local Bridge');
  console.log('==================================================\n');
});
