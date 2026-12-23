// Public OpenHarmony API typings only. This does not sign/compile a HAP.
import { mkdtempSync, readdirSync, readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { tmpdir } from 'node:os'
import ts from 'typescript'
if (!process.argv[2]) throw Error('Provide interface_sdk-js root with kits/ and api/')
const sdk = resolve(process.argv[2])
const temp = mkdtempSync(join(tmpdir(), 'harbordav-check-'))
const base = 'entry/src/main/ets/'
try {
  cpSync(base + 'core', temp + '/core', { recursive: true })
  for (const folder of ['platform', 'entryability']) {
    mkdirSync(temp + '/' + folder)
    for (const file of readdirSync(base + folder)) {
      writeFileSync(
        temp + '/' + folder + '/' + file.replace(/\.ets$/, '.ts'),
        readFileSync(base + folder + '/' + file)
      )
    }
  }
  writeFileSync(
    temp + '/globals.d.ts',
    'type int=number; type long=number; type double=number; type float=number;'
  )
  writeFileSync(
    temp + '/tsconfig.json',
    JSON.stringify({
      compilerOptions: {
        target: 'ES2020',
        module: 'ESNext',
        moduleResolution: 'Bundler',
        strict: true,
        skipLibCheck: true,
        noEmit: true,
        paths: {
          '@kit.*': [sdk + '/kits/@kit.*'],
          '@ohos.*': [sdk + '/api/@ohos.*'],
          '@system.*': [sdk + '/api/@system.*']
        }
      }
    })
  )
  const config = ts.getParsedCommandLineOfConfigFile(temp + '/tsconfig.json', {}, ts.sys)
  const host = ts.createCompilerHost(config.options)
  const read = host.readFile
  host.readFile = (file) =>
    read(file)?.replace(/\/\*\*\* if arkts static \*\/[\s\S]*?\/\*\*\* endif \*\//gi, '')
  const program = ts.createProgram(config.fileNames, config.options, host)
  const errors = ts.getPreEmitDiagnostics(program)
  if (errors.length) {
    console.error(ts.formatDiagnostics(errors, host))
    process.exitCode = 1
  } else console.log('OpenHarmony platform type check OK')
} finally {
  rmSync(temp, { recursive: true, force: true })
}
