/**
 * Stands in for an iPhone or an Android phone. It runs the JavaScript that goes into the app, keeps the tree of
 * views the app asks for, and answers for everything on a phone that is native code. It starts in a second on any
 * computer, so it runs with every check. It draws nothing: how the app looks, and whether the native code works, only
 * a simulated or a real phone can say (tests/phones/journeys.test.cjs).
 */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { setTimeout: wait } = require('node:timers/promises');
const vm = require('node:vm');

const mobile = path.join(__dirname, '..', '..', 'mobile');
const { version } = JSON.parse(fs.readFileSync(path.join(mobile, 'node_modules/react-native/package.json'), 'utf8'));
const { name: APP } = require('../../mobile/app.json');
const { scheme } = require('../../mobile/src/shared/brand.json');
const PATIENCE_MS = 20_000;

/** The same JavaScript that a release build packs, before Hermes turns it into its own format. */
function pack(platform) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'phone-'));
  const file = path.join(folder, 'app.js');
  const args = ['react-native', 'bundle', '--platform', platform, '--dev', 'false', '--minify', 'false', '--entry-file', 'index.js', '--bundle-output', file];
  const { status, stdout, stderr } = spawnSync('npx', args, { cwd: mobile, encoding: 'utf8' });
  if (status !== 0) {
    throw new Error(`The app for ${platform} cannot be packed:\n${stdout}${stderr}`);
  }
  const code = fs.readFileSync(file, 'utf8');
  fs.rmSync(folder, { recursive: true });
  return code;
}

const SCREEN = { width: 390, height: 844, scale: 3, fontScale: 1 };
const PIXELS = { width: 1170, height: 2532, scale: 3, fontScale: 1, densityDpi: 480 };
const EDGES = { top: 47, right: 0, bottom: 34, left: 0 };
const KEYBOARD = 336;
const PLACE = [0, 0, SCREEN.width, 100];
/** What is left of a page while someone writes. */
const PAGE = [0, 0, SCREEN.width, SCREEN.height - KEYBOARD];

const direct = (...names) => names.map((name) => [`top${name}`, { registrationName: `on${name}` }]);
const bubbling = (...names) => names.map((name) => [`top${name}`, { phasedRegistrationNames: { bubbled: `on${name}`, captured: `on${name}Capture` } }]);
const EVENTS = {
  directEventTypes: Object.fromEntries(direct('Layout', 'InsetsChange', 'Scroll', 'ContentSizeChange', 'Load', 'LoadEnd', 'Error', 'Press', 'MapReady', 'RegionChange', 'Dismissed', 'RequestClose')),
  bubblingEventTypes: Object.fromEntries(bubbling('Change', 'Focus', 'Blur', 'SubmitEditing', 'EndEditing', 'KeyPress', 'TouchStart', 'TouchMove', 'TouchEnd', 'TouchCancel')),
};
/** What a view passes on to the native side, of all that it was given. Only what is read here. */
const PASSED_ON = Object.fromEntries(
  ['accessibilityLabel', 'accessible', 'horizontal', 'onLayout', 'onInsetsChange', 'onScroll', 'placeholder', 'text'].map((name) => [name, true])
);

const nothing = () => undefined;
const listeners = { addListener: nothing, removeListeners: nothing };

/**
 * `stored` is what the app kept on this phone the last time, such as the language somebody chose. `photo` is the one
 * picture in its library, and `here` where the phone is.
 */
function start({ code, platform, stored = {}, link = null, inFlight = false, photo = null, here = null }) {
  const views = new Map([[1, { name: 'Screen', props: {}, children: [] }]]);
  const memory = new Map(Object.entries(stored));
  const clocks = new Map();
  const blobs = new Map();
  const requests = new Map();
  const crashes = [];
  let bridge = null;
  let changedAt = performance.now();
  let clockStyle = 'default';
  let place = PLACE;
  let movedTo = 0;
  let isOver = false;
  let isInFlight = inFlight;
  const slow = new Map();

  const tell = (module, method, ...args) => !isOver && bridge.callFunctionReturnFlushedQueue(module, method, args);
  const shout = (name, value) => tell('RCTDeviceEventEmitter', 'emit', name, value);
  /** Native code answers a moment later, never in the middle of what the app is doing. */
  const soon = (work) => void setImmediate(() => {
    if (!isOver) {
      work();
      bridge.flushedQueue();
    }
  });
  const later = (value) => ({ then: (done) => soon(() => done(value)) });
  const happen = (tag, name, about = {}) => soon(() => tell('RCTEventEmitter', 'receiveEvent', tag, name, { target: tag, ...about }));

  const UIManager = {
    getConstants: () => ({ customBubblingEventTypes: {}, customDirectEventTypes: {}, LazyViewManagersEnabled: true, ViewManagerNames: [] }),
    getConstantsForViewManager: () => ({ NativeProps: { ...PASSED_ON }, Commands: {}, Constants: {} }),
    getDefaultEventTypes: () => EVENTS,
    createView: (tag, name, _root, props) => {
      changedAt = performance.now();
      views.set(tag, { name, props: { ...props }, children: [] });
      if (name === 'RNCSafeAreaProvider') {
        happen(tag, 'topInsetsChange', { insets: EDGES, frame: { x: 0, y: 0, width: SCREEN.width, height: SCREEN.height } });
      }
      if (props?.onLayout) {
        happen(tag, 'topLayout', { layout: { x: 0, y: 0, width: SCREEN.width, height: SCREEN.height } });
      }
    },
    updateView: (tag, _name, props) => {
      changedAt = performance.now();
      Object.assign(views.get(tag).props, props);
    },
    setChildren: (tag, children) => {
      views.get(tag).children = [...children];
    },
    manageChildren: (tag, from, to, added, places, removed) => {
      changedAt = performance.now();
      const before = views.get(tag).children;
      const leaving = new Set([...(from ?? []), ...(removed ?? [])]);
      const after = before.filter((_, at) => !leaving.has(at));
      const arriving = [...(to ?? []).map((at, n) => [at, before[from[n]]]), ...(places ?? []).map((at, n) => [at, added[n]])];
      arriving.sort(([one], [other]) => one - other).forEach(([at, child]) => after.splice(at, 0, child));
      views.get(tag).children = after;
    },
    measure: (_tag, done) => soon(() => done(...PLACE, 0, 0)),
    measureInWindow: (tag, done) => soon(() => done(...(views.get(tag).name === 'RCTScrollView' ? PAGE : place))),
    measureLayout: (_tag, _to, _failed, done) => soon(() => done(...PLACE)),
    dispatchViewManagerCommand: (_tag, command, about) => {
      if (command === 'scrollTo') movedTo = about[1];
    },
    ...Object.fromEntries(['setJSResponder', 'clearJSResponder', 'configureNextLayoutAnimation'].map((name) => [name, nothing])),
  };

  const bytesOf = ({ blobId, offset, size }) => blobs.get(blobId).subarray(offset, offset + size);

  /** The network is the real one: the emulators answer. An address that begins with "file" is on the phone itself. */
  async function send(id, { method, url, headers, data, kind, isLive }) {
    const stop = new AbortController();
    requests.set(id, stop);
    try {
      const isFile = url.startsWith('file:');
      if (isInFlight && !isFile) throw new Error('No connection');
      const body = data.blob ? bytesOf(data.blob) : data.string || undefined;
      // Only the Android emulator knows this address of the computer it runs on.
      const answer = isFile ? new Response(photo) : await fetch(url.replace('10.0.2.2', '127.0.0.1'), { method, headers, body, signal: stop.signal });
      for (const [part, ms] of slow) if (url.includes(part)) await wait(ms, null, { ref: false });
      // Android says nothing about a file before it hands it over.
      if (!isFile || platform === 'ios') soon(() => shout('didReceiveNetworkResponse', [id, answer.status, Object.fromEntries(answer.headers), url]));
      // Only text arrives piece by piece. Everything else comes as a whole.
      const isPieces = isLive && kind === 'text';
      const parts = [];
      const letters = new TextDecoder();
      for await (const part of answer.body ?? []) {
        parts.push(part);
        if (isPieces) soon(() => shout('didReceiveNetworkIncrementalData', [id, letters.decode(part, { stream: true }), -1, -1]));
      }
      const whole = Buffer.concat(parts);
      if (kind === 'blob') {
        blobs.set(`answer ${id}`, whole);
        soon(() => shout('didReceiveNetworkData', [id, { blobId: `answer ${id}`, offset: 0, size: whole.length }]));
      } else if (!isPieces) {
        soon(() => shout('didReceiveNetworkData', [id, whole.toString(kind === 'base64' ? 'base64' : 'utf8')]));
      }
      soon(() => shout('didCompleteNetworkResponse', [id, null, false]));
    } catch (error) {
      soon(() => shout('didCompleteNetworkResponse', [id, String(error.cause ?? error), false]));
    }
    requests.delete(id);
  }
  let lastRequest = 0;
  const Networking = {
    ...listeners,
    sendRequest:
      platform === 'ios'
        ? ({ method, url, headers, data, responseType, incrementalUpdates }, done) => {
            lastRequest += 1;
            const id = lastRequest;
            soon(() => done(id));
            soon(() => send(id, { method, url, headers, data, kind: responseType, isLive: incrementalUpdates }));
          }
        : (method, url, id, headers, data, kind, isLive) => soon(() => send(id, { method, url, headers, data, kind, isLive })),
    abortRequest: (id) => requests.get(id)?.abort(),
  };

  const reactNativeVersion = Object.fromEntries(['major', 'minor', 'patch'].map((part, at) => [part, Number(version.split('.')[at])]));
  const constants = (values) => ({ getConstants: () => values });
  const Linking = { ...listeners, getInitialURL: () => Promise.resolve(link), canOpenURL: () => Promise.resolve(true), openURL: () => Promise.resolve() };
  const native = {
    UIManager,
    Networking,
    LinkingManager: Linking,
    IntentAndroid: Linking,
    PlatformConstants: constants(
      platform === 'ios'
        ? { osVersion: '26.5', systemName: 'iOS', interfaceIdiom: 'phone', isTesting: false, reactNativeVersion }
        : { Version: 36, Release: '16', Model: '', Brand: '', Manufacturer: '', uiMode: 'normal', isTesting: false, reactNativeVersion }
    ),
    SourceCode: constants({ scriptURL: 'file:///app.js' }),
    DeviceInfo: constants({
      isEdgeToEdge: true,
      Dimensions: platform === 'ios' ? { window: SCREEN, screen: SCREEN } : { windowPhysicalPixels: PIXELS, screenPhysicalPixels: PIXELS },
    }),
    I18nManager: { ...constants({ isRTL: false, doLeftAndRightSwapInRTL: true, localeIdentifier: 'en_US' }), allowRTL: nothing },
    StatusBarManager: { ...constants({ HEIGHT: EDGES.top, DEFAULT_BACKGROUND_COLOR: 0 }), setStyle: (style) => (clockStyle = style) },
    AppState: { ...listeners, ...constants({ initialAppState: 'active' }), getCurrentAppState: (done) => done({ app_state: 'active' }) },
    Appearance: { ...listeners, getColorScheme: () => 'light' },
    RNCAsyncStorage: {
      multiGet: (keys, done) => soon(() => done(null, keys.map((key) => [key, memory.get(key) ?? null]))),
      multiSet: (pairs, done) => {
        pairs.forEach(([key, value]) => memory.set(key, value));
        soon(() => done(null));
      },
      multiRemove: (keys, done) => {
        keys.forEach((key) => memory.delete(key));
        soon(() => done(null));
      },
    },
    Timing: {
      createTimer: (id, duration, _since, isRepeated) => {
        const ring = () => {
          if (!isRepeated) clocks.delete(id);
          tell('JSTimers', 'callTimers', [id]);
        };
        clocks.set(id, isRepeated ? setInterval(ring, Math.max(duration, 16)) : setTimeout(ring, duration));
      },
      deleteTimer: (id) => {
        clearTimeout(clocks.get(id));
        clocks.delete(id);
      },
    },
    ExceptionsManager: {
      reportException: ({ message, stack = [] }) => {
        // Firestore says it like an error. In flight mode it is none.
        if (isInFlight && message.includes('Could not reach Cloud Firestore backend')) return;
        crashes.push(`${message} (${stack.slice(0, 4).map(({ methodName }) => methodName).join(' < ')})`);
      },
      reportFatalException: (message) => crashes.push(message),
      reportSoftException: (message) => crashes.push(message),
    },
    BlobModule: {
      ...constants({ BLOB_URI_SCHEME: 'blob', BLOB_URI_HOST: null }),
      createFromParts: (parts, id) => void blobs.set(id, Buffer.concat(parts.map(({ type, data }) => (type === 'blob' ? bytesOf(data) : Buffer.from(data))))),
    },
    FileReaderModule: { readAsText: (blob) => later(bytesOf(blob).toString('utf8')), readAsDataURL: (blob) => later(`data:;base64,${bytesOf(blob).toString('base64')}`) },
    ImagePicker: { launchImageLibrary: (_wish, done) => soon(() => done({ assets: [{ uri: 'file:///photo.jpg', width: 2000, height: 1500, type: 'image/jpeg' }] })) },
    // Whoever holds this phone gives their approximate position, and no other.
    PermissionsAndroid: { requestMultiplePermissions: (names) => later(Object.fromEntries(names.map((name) => [name, name.includes('COARSE') ? 'granted' : 'denied']))), requestPermission: () => later('denied') },
    RNFusedLocation: { ...listeners, requestAuthorization: () => later('granted'), getCurrentPosition: (_wish, done) => soon(() => done({ coords: { latitude: here[0], longitude: here[1] } })) },
    // Newer names of what stands above. The app takes the first that exists.
    PlatformLocalStorage: null,
    RNC_AsyncSQLiteDBStorage: null,
    NativeReactNativeFeatureFlagsCxx: null,
  };
  /** A native part nobody described here. It can be called, and does nothing. */
  const silent = new Proxy({}, { get: (_, name) => (name === 'getConstants' ? () => ({}) : typeof name === 'string' && name !== 'then' ? nothing : undefined) });

  const world = { TextEncoder, TextDecoder, Intl, console: Object.fromEntries(Object.keys(console).map((name) => [name, nothing])) };
  world.global = world;
  world.nativePerformanceNow = () => performance.now();
  world.nativeLoggingHook = nothing;
  world.nativeModuleProxy = new Proxy({}, { get: (_, name) => (name in native ? withRest(native[name]) : /Cxx$|^Dev|LogBox/.test(name) ? null : silent) });
  vm.runInContext(code, vm.createContext(world), { filename: 'app.js' });
  bridge = world.__fbBatchedBridge;
  tell('AppRegistry', 'runApplication', APP, { rootTag: 1, initialProps: {} });

  function withRest(module) {
    return module && new Proxy(module, { get: (own, name) => (name in own || typeof name !== 'string' ? own[name] : silent[name]) });
  }

  /** Every view on the screen, and which way it runs. Pages opened later come later. */
  function* onScreen(tag = 1, around = 'ltr') {
    const view = views.get(tag);
    const direction = view.props.direction ?? around;
    yield { tag, direction, ...view };
    for (const child of view.children) yield* onScreen(child, direction);
  }
  const textIn = (tag) => [...onScreen(tag)].flatMap(({ name, props }) => (name === 'RCTRawText' ? [props.text] : [])).join('');
  /** By its name, the way a screen reader finds it: what it is called, or else the words in it. */
  const find = (words) => [...onScreen()].findLast(({ tag, props }) => (props.accessibilityLabel ?? props.placeholder ?? (props.accessible ? textIn(tag) : null)) === words);

  const phone = {
    /** Every word on the screen, and the names of buttons and pictures. */
    words: () => [...onScreen()].flatMap(({ name, props }) => [name === 'RCTRawText' ? props.text : null, props.accessibilityLabel, props.placeholder]).filter(Boolean),
    /** Whether there is a native view like this, such as a map, or a page that keeps room for the keyboard. */
    has: (isMeant) => [...onScreen()].some(isMeant),
    /** All the words in a view and in what is inside it. */
    textIn,
    /** `light-content` or `dark-content`: the colour of the phone's own clock. */
    clock: () => clockStyle,
    async until(isTrue, what) {
      const end = performance.now() + PATIENCE_MS;
      while (!isTrue()) {
        if (crashes.length > 0) throw new Error(`The app crashed: ${crashes[0]}`);
        if (performance.now() > end) throw new Error(`${what} did not come. On the screen: ${phone.words().join(' | ')}`);
        await wait(20);
      }
    },
    see: (words) => phone.until(() => phone.words().some((text) => (words instanceof RegExp ? words.test(text) : text === words)), `"${words}"`),
    /** Until nothing on the screen has changed for a while. */
    settled: () => phone.until(() => performance.now() - changedAt > 300, 'A quiet moment'),
    /** Follows a link into the app, which is already open. */
    open: (path) => soon(() => shout('url', { url: `${scheme}://${path}` })),
    async press(words) {
      await phone.until(() => find(words), `Something called "${words}"`);
      const touch = { identifier: 1, target: find(words).tag, pageX: 10, pageY: 10, locationX: 10, locationY: 10, timestamp: performance.now() };
      soon(() => tell('RCTEventEmitter', 'receiveTouches', 'topTouchStart', [touch], [0]));
      soon(() => tell('RCTEventEmitter', 'receiveTouches', 'topTouchEnd', [touch], [0]));
    },
    async type(words, text) {
      await phone.until(() => find(words), `A field called "${words}"`);
      happen(find(words).tag, 'topChange', { text, eventCount: 1 });
    },
    /** Moves the page that was opened last, up by so many points. */
    scroll(y) {
      const { tag } = [...onScreen()].findLast(({ name, props }) => name === 'RCTScrollView' && !props.horizontal);
      happen(tag, 'topScroll', { contentOffset: { x: 0, y }, contentSize: { width: SCREEN.width, height: 3000 }, layoutMeasurement: { width: SCREEN.width, height: SCREEN.height } });
    },
    /** Opens the phone's keyboard, or closes it. An iPhone says so before it moves, Android afterwards. */
    keyboard(isOpen) {
      const about = { duration: 250, easing: 'keyboard', endCoordinates: { screenX: 0, screenY: SCREEN.height - (isOpen ? KEYBOARD : 0), width: SCREEN.width, height: KEYBOARD } };
      for (const name of platform === 'ios' ? ['Will', 'Did'] : ['Did']) {
        soon(() => shout(`keyboard${name}${isOpen ? 'Show' : 'Hide'}`, about));
      }
    },
    /** Says where the app finds what it measures from now on. It knows no layout, so everything lies there. */
    lay: (top, height) => void (place = [0, top, SCREEN.width, height]),
    /** How far the app has moved a page by itself. */
    movedTo: () => movedTo,
    /** Breaks the app, and waits until it has closed. */
    async crash(message) {
      soon(() => world.ErrorUtils.reportFatalError(new Error(message)));
      while (crashes.length === 0) await wait(20);
      crashes.length = 0;
    },
    /** Flight mode, on or off. What is on its way breaks off. */
    fly(isOn) {
      isInFlight = isOn;
      if (isOn) requests.forEach((request) => request.abort());
    },
    /** From now on every answer from an address with this in it takes so long. */
    slow: (part, ms) => void slow.set(part, ms),
    /** What the app has kept on this phone, for the next time it starts. */
    kept: () => Object.fromEntries(memory),
    /** Switches it off. It fails when something went wrong on the way that nobody looked at. */
    stop() {
      isOver = true;
      clocks.forEach((clock) => clearTimeout(clock));
      requests.forEach((request) => request.abort());
      if (crashes.length > 0) throw new Error(`The app crashed: ${crashes[0]}`);
    },
  };
  return phone;
}

module.exports = { KEYBOARD, pack, start };
