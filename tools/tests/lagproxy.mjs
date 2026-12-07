// usage: node tools/tests/lagproxy.mjs LISTEN_PORT TARGET_PORT DELAY_MS
// TCP proxy that delays every chunk by D ms in each direction
import net from 'node:net';
const [lport, tport, D] = [+process.argv[2], +process.argv[3], +process.argv[4]];
net.createServer((c) => {
  const s = net.connect(tport, '127.0.0.1');
  c.on('data', (d) => setTimeout(() => s.writable && s.write(d), D));
  s.on('data', (d) => setTimeout(() => c.writable && c.write(d), D));
  c.on('close', () => s.destroy()); s.on('close', () => c.destroy());
  c.on('error', () => {}); s.on('error', () => {});
}).listen(lport);
