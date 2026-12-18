/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: 'widget',
  name: 'AscendWidget',
  displayName: 'Ascend',
  bundleIdentifier: '.widget',
  deploymentTarget: '18.0',
  frameworks: ['SwiftUI', 'WidgetKit', 'ActivityKit'],
  colors: {
    $accent: '#C8F53C',
    $widgetBackground: '#0B0B0D',
  },
  entitlements: {
    'keychain-access-groups': config.ios.entitlements['keychain-access-groups'],
    'com.apple.security.application-groups': config.ios.entitlements['com.apple.security.application-groups'],
  },
});
