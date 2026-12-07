const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// react-three-fiber/native loads three with `require('three')`, which picks three's CommonJS build. That build calls
// Node's `process.emitWarning` on load (crashing React Native) and would be a second copy of three next to the ES
// module build our own code imports. Send every bare `three` import to the one ES module build.
const THREE_MODULE = path.resolve(__dirname, 'node_modules/three/build/three.module.js');
const defaultResolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'three') return { type: 'sourceFile', filePath: THREE_MODULE };
  return (defaultResolve ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = withNativeWind(config, { input: './global.css' });
