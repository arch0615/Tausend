// Manual Jest mock. src/notifications/messaging.ts imports getApps() so it can skip push
// setup when no native Firebase app exists. The real package builds a native event emitter
// at import time and throws under Jest.
module.exports = {
  getApps: () => [{ name: '[DEFAULT]' }],
};
