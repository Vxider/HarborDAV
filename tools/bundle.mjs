import { build } from 'esbuild'
await build({
  entryPoints: ['src/index.ts'],
  bundle: true,
  platform: 'neutral',
  mainFields: ['module', 'main'],
  format: 'esm',
  target: 'es2020',
  charset: 'utf8',
  outfile: 'entry/src/main/ets/core/index.js',
  banner: {
    js: '// Generated from src/ by npm run build:core. See resources/rawfile/THIRD_PARTY_NOTICES.txt.'
  }
})
