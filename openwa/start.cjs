// open-wa'yı başlatır ve çıktısını izler.
// open-wa, tarayıcı açılamadığında ("Bootstrap failed") API sunucusunu ayakta bırakır ama WhatsApp'ı
// bir daha denemez; konteyner sağlıklı görünür, her gönderim HTTP 503 ile reddedilir. Bu durumda süreç
// burada sonlandırılır ki Docker konteyneri yeniden başlatsın ve açılış baştan denensin.
const { spawn } = require('node:child_process');

const RESTART_DELAY_MS = 20_000; // sürekli çöken bir açılışta sunucuyu yormamak için
const FAILED = /Bootstrap failed|the client failed to start/i;

const child = spawn(process.execPath, ['node_modules/@open-wa/wa-automate/dist/cli.cjs', ...process.argv.slice(2)], {
  stdio: ['inherit', 'pipe', 'pipe'],
});

let failing = false;
function watch(stream, out) {
  let tail = '';
  stream.on('data', (chunk) => {
    out.write(chunk);
    if (failing) return;
    tail = (tail + chunk).slice(-4000);
    if (!FAILED.test(tail)) return;
    failing = true;
    console.error(`[start] open-wa WhatsApp'ı başlatamadı; konteyner ${RESTART_DELAY_MS / 1000} sn sonra yeniden başlatılmak üzere kapanıyor.`);
    setTimeout(() => {
      child.kill('SIGTERM');
      setTimeout(() => process.exit(1), 5000).unref();
    }, RESTART_DELAY_MS);
  });
}
watch(child.stdout, process.stdout);
watch(child.stderr, process.stderr);

for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => child.kill(sig));
child.on('exit', (code, signal) => process.exit(failing ? 1 : (code ?? (signal ? 1 : 0))));
