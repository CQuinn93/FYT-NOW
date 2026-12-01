// Learn more https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// @anthropic-ai/sdk's ESM build (.mjs) has a circular import
// (BetaToolRunner -> resources/beta -> beta/messages -> BetaToolRunner). Under Metro's
// Babel ESM->CJS interop that cycle throws at startup:
//   TypeError: Cannot read property 'BetaToolRunner' of undefined
// The SDK's CommonJS build handles the cycle fine, so resolve the package with the
// "require" export condition instead of "import".
const SDK = '@anthropic-ai/sdk';
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === SDK || moduleName.startsWith(`${SDK}/`)) {
    return context.resolveRequest(
      { ...context, unstable_conditionNames: ['require', 'react-native'] },
      moduleName,
      platform,
    );
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
