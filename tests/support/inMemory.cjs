/**
 * Builds the sample town on the database of the demo (mobile/demo/database.cjs) and prints every document. It is a
 * program of its own, because here the backend's libraries are replaced, the way webpack does it for the demo.
 */
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const draw = require('../../functions/node_modules/sharp');
const server = require('../../mobile/demo/server.cjs');
const { photoFile, toText } = require('./town.cjs');

/** The browser draws with its canvas. Here the library of the real backend does it, on the same kind of data. */
function sharp(blob) {
  const steps = [];
  const picture = new Proxy({}, {
    get: (_, name) =>
      name === 'toBuffer'
        ? async (how) => {
            const start = draw(Buffer.from(await blob.arrayBuffer()));
            const { data, info } = await steps.reduce((image, [step, about]) => image[step](...about), start).toBuffer(how);
            return { data: new Blob([data]), info };
          }
        : (...about) => void steps.push([name, about]) || picture,
  });
  return picture;
}

const load = Module._load;
Module._load = (name, ...rest) => (/^firebase-(admin|functions)\//.test(name) ? server : name === 'sharp' ? sharp : load(name, ...rest));
const { fillTown } = require('../../scripts/sample-town.cjs');

fillTown({
  nowMs: Number(process.argv[2]),
  createPerson: async (email) => {
    const uid = email.split('@')[0];
    server.people.set(uid, { uid, email });
    return uid;
  },
  sendPhoto: (drawing, to) => server.getStorage().bucket().file(to).save(new Blob([fs.readFileSync(photoFile(root, drawing))])),
}).then(() => process.stdout.write(toText([...server.db.documents])));
