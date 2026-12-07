// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  { ignores: ['dist/*', 'node_modules/*', '.expo/*'] },
  {
    rules: {
      // react-three-fiber JSX uses Three.js props (args, position, castShadow, ...) that this DOM-oriented rule does not know.
      'react/no-unknown-property': 'off',
      // React Compiler rules. They reject idiomatic r3f (mutating Three.js objects inside useFrame) and Reanimated
      // (`sharedValue.value = ...`) code. The web build linted without them; keep that baseline.
      'react-hooks/immutability': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/use-memo': 'off',
      'react-hooks/set-state-in-effect': 'off',
      'react/no-unescaped-entities': 'off',
    },
  },
]);
