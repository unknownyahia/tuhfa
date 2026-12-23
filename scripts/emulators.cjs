/** What a script that starts the emulators needs. */
const { spawnSync } = require('node:child_process');
const net = require('node:net');
const path = require('node:path');

const PORTS = [5001, 8080, 9099, 9199];
const OLDEST_JAVA = 21;

/** Where Macs keep a Java that `java` does not lead to. Android Studio brings one of its own. */
function javaHomesOnMac() {
  const listed = spawnSync('/usr/libexec/java_home', ['-v', `${OLDEST_JAVA}+`], { encoding: 'utf8' }).stdout?.trim();
  const brewed = ['/opt/homebrew/opt', '/usr/local/opt'].flatMap((folder) => [`${folder}/openjdk@${OLDEST_JAVA}`, `${folder}/openjdk`]);
  return [listed, ...brewed, '/Applications/Android Studio.app/Contents/jbr/Contents/Home'];
}

/**
 * The Firestore emulator is a Java program and refuses anything older than 21. Android is built with 17,
 * and whoever builds it has `java` lead there. So the others on this computer are tried too.
 */
function findJava() {
  const homes = [process.env.JAVA_HOME, ...(process.platform === 'darwin' ? javaHomesOnMac() : [])].filter(Boolean);
  let newest = 0;
  for (const folder of ['', ...homes.map((home) => path.join(home, 'bin'))]) {
    const { stdout, stderr } = spawnSync(path.join(folder, 'java'), ['-version'], { encoding: 'utf8' });
    const version = Number(/version "(\d+)/.exec(`${stderr}${stdout}`)?.[1] ?? 0);
    if (version >= OLDEST_JAVA) {
      return { isFound: true, folder, version };
    }
    newest = Math.max(newest, version);
  }
  return { isFound: false, folder: '', version: newest };
}

const java = findJava();

const env = {
  ...process.env,
  PATH: [java.folder, process.env.PATH].filter(Boolean).join(path.delimiter),
  // The emulators keep one Node process for every function that was called. This makes each a sixth smaller.
  NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --max-semi-space-size=1`.trim(),
  // Firestore keeps closed pages in memory for a while and stops answering when it runs out.
  JAVA_TOOL_OPTIONS: `${process.env.JAVA_TOOL_OPTIONS ?? ''} -Xmx3g`.trim(),
};

function isOpen(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host: '127.0.0.1' });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => resolve(false));
  });
}

/** Which of these ports another program on this computer already uses. */
async function busyPorts(ports) {
  const open = await Promise.all(ports.map(isOpen));
  return ports.filter((_, index) => open[index]);
}

module.exports = { PORTS, busyPorts, env, java };
