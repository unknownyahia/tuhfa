declare const __webpack_public_path__: string;

/** Empty on a server of our own. webpack.config.js takes it from the address in mobile/env. */
export const FOLDER = __webpack_public_path__.replace(/\/$/, '');
