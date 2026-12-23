/**
 * Which project a script works on, and whether it may write. On the local emulators `--apply` is enough.
 * A real project has to be named twice, so that nobody changes it by pressing the arrow key and Enter.
 *
 * Credentials: FIRESTORE_EMULATOR_HOST for the emulator, otherwise
 * `gcloud auth application-default login` with access to the project.
 */
const LOCAL = 'demo-app';

function readTarget(argv, known = []) {
  const args = { '--project': LOCAL };
  for (let index = 0; index < argv.length; index += 1) {
    const [flag, inline] = argv[index].split('=');
    if (flag === '--apply') args[flag] = true;
    else if (['--project', '--confirm', ...known].includes(flag)) args[flag] = inline ?? argv[(index += 1)];
    else throw new Error(`Unknown option: ${flag}`);
  }
  const { '--project': project, '--apply': apply = false, '--confirm': confirm } = args;
  if (project === LOCAL) {
    process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080';
  } else if (apply && !process.env.FIRESTORE_EMULATOR_HOST && confirm !== project) {
    throw new Error(`This would change the live project "${project}". To go ahead, add: --confirm ${project}`);
  }
  process.env.GCLOUD_PROJECT = project;
  process.env.GOOGLE_CLOUD_PROJECT = project;
  return { ...args, project, apply };
}

module.exports = { readTarget };
