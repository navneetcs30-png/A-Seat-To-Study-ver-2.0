import { spawn } from 'child_process';

function startTunnel() {
  console.log('[TUNNEL] Launching localtunnel on port 5000...');
  const tunnel = spawn('npx', ['--yes', 'localtunnel', '--port', '5000'], {
    shell: true,
    stdio: 'inherit'
  });

  tunnel.on('close', (code) => {
    console.log(`[TUNNEL] Disconnected with code ${code}. Reconnecting in 3s...`);
    setTimeout(startTunnel, 3000);
  });

  tunnel.on('error', (err) => {
    console.error('[TUNNEL ERROR]', err);
    setTimeout(startTunnel, 3000);
  });
}

startTunnel();
