// This edition requests no device permissions and never invokes vibration APIs.
const noop = (..._args: unknown[]): void => {};
export const haptics = { enabled: false, setEnabled: noop, tap: noop, land: noop,
  warn: noop, bump: noop, death: noop, thud: noop, win: noop };
