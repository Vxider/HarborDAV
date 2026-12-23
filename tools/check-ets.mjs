import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { readdirSync } from 'node:fs'
const sdk = resolve(process.argv[2])
const loader = sdk + '/build-tools/ets-loader'
const ts = createRequire(import.meta.url)(loader + '/node_modules/typescript')
const config = ts.readConfigFile(loader + '/tsconfig.esm.json', ts.sys.readFile).config
const options = ts.convertCompilerOptionsFromJson(config.compilerOptions, loader).options
options.noEmit = true
options.strict = true
options.etsAnnotationsEnable = true
options.etsLoaderPath = loader
options.needDoArkTsLinter = true
options.compatibleSdkVersion = 23
options.paths = {
  '@kit.*': [sdk + '/kits/@kit.*'],
  '@ohos.*': [sdk + '/api/@ohos.*'],
  '@system.*': [sdk + '/api/@system.*']
}
const base = resolve('entry/src/main/ets')
const files = readdirSync(base, { recursive: true })
  .filter((s) => s.endsWith('.ets'))
  .map((s) => base + '/' + s)
const decl = loader + '/declarations'
files.push(decl + '/global.d.ts', decl + '/index-full.d.ts')
const host = ts.createIncrementalCompilerHost(options)
const builder = ts.createEmitAndSemanticDiagnosticsBuilderProgram(files, options, host)
const program = builder.getProgram()
const diagnostics = ts.getPreEmitDiagnostics(program)
const lint = ts.ArkTSLinter_1_1.runArkTSLinter(builder, undefined, () => {}, '1.1')
console.log(
  'ArkTS diagnostics',
  lint.length,
  lint.slice(0, 3).map((d) => d.messageText)
)
const errors = diagnostics.concat(lint).filter((d) => d.category === ts.DiagnosticCategory.Error)
if (errors.length) {
  console.error(ts.formatDiagnostics(errors, host))
  process.exitCode = 1
} else console.log('ETS syntax and type checks passed')
