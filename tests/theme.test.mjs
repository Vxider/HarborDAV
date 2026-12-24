import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'

const read = (path) => readFileSync('entry/src/main/' + path, 'utf8')
const page = read('ets/pages/Index.ets')
const ability = read('ets/entryability/EntryAbility.ets')
const palette = (mode) => {
  const { color } = JSON.parse(read('resources/' + mode + '/element/color.json'))
  const colors = Object.fromEntries(color.map(({ name, value }) => [name, value]))
  assert.equal(Object.keys(colors).length, color.length)
  for (const value of Object.values(colors)) assert.match(value, /^#[0-9a-f]{6}$/i)
  return colors
}
const light = palette('base')
const dark = palette('dark')

test('both themes resolve page colors, startup background and section icons', () => {
  assert.deepEqual(Object.keys(light).sort(), Object.keys(dark).sort())
  const entry = JSON.parse(read('module.json5')).module.abilities[0]
  assert.equal(entry.startWindowBackground, '$color:start_window_background')
  assert.doesNotMatch(page, /#[0-9a-f]{6}|Color\.(White|Black)/i)
  for (const [, key] of page.matchAll(/\$r\('app\.color\.(\w+)'\)/g)) {
    assert.ok(light[key], 'Unresolved UI color ' + key)
  }
  for (const mode of ['base', 'dark']) {
    for (const icon of ['calendar_mark', 'contacts_mark']) {
      assert.match(read('resources/' + mode + '/media/' + icon + '.svg'), /<svg /)
    }
  }
})

// WCAG relative luminance for opaque sRGB colors.
function luminance(hex) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map((channel) => {
      const c = parseInt(channel, 16) / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

for (const [mode, colors] of Object.entries({ light, dark })) {
  test(mode + ' theme maintains 4.5:1 contrast for text and actions', () => {
    const backgrounds = [
      'start_window_background',
      'surface',
      'accent_surface',
      'review_background',
      'selected_field'
    ]
    const pairs = {
      text_primary: [...backgrounds, 'phone_surface', 'cloud_surface'],
      text_secondary: backgrounds,
      accent: backgrounds,
      on_action: ['action', 'danger_action'],
      danger: ['surface', 'start_window_background', 'danger_surface'],
      warning: ['surface'],
      phone_text: ['phone_surface'],
      cloud_text: ['cloud_surface']
    }
    for (const [fg, surfaces] of Object.entries(pairs)) {
      for (const bg of surfaces) {
        const a = luminance(colors[fg])
        const b = luminance(colors[bg])
        const contrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
        assert.ok(contrast >= 4.5, fg + ' on ' + bg + ' has contrast ' + contrast.toFixed(2))
      }
    }
  })
}

test('window and system bars follow the system at launch, on changes and on resume', () => {
  // Exercise the actual ability lifecycle with stand-ins for the device APIs.
  const { outputText } = ts.transpileModule(ability, {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS }
  })
  const exports = {}
  const kits = {
    '@kit.AbilityKit': {
      UIAbility: class {},
      ConfigurationConstant: { ColorMode: { COLOR_MODE_NOT_SET: -1 } }
    },
    '@kit.PerformanceAnalysisKit': { hilog: { warn: assert.fail, error: assert.fail } }
  }
  runInNewContext(outputText, { exports, require: (name) => kits[name] })
  const app = new exports.default()
  let colors = dark
  let mode
  let background
  let bars
  let loads = 0
  app.context = {
    getApplicationContext: () => ({
      setColorMode: (v) => {
        mode = v
      }
    }),
    resourceManager: { getColorByNameSync: (name) => parseInt('ff' + colors[name].slice(1), 16) }
  }
  const main = {
    setWindowBackgroundColor: (value) => {
      background = value
    },
    setWindowSystemBarProperties: async (value) => {
      bars = value
    }
  }
  const check = () => {
    assert.equal(background.toUpperCase(), colors.start_window_background)
    for (const bar of ['statusBar', 'navigationBar']) {
      assert.equal(bars[bar + 'Color'], background)
      assert.equal(bars[bar + 'ContentColor'].toUpperCase(), colors.text_primary)
    }
  }
  app.onCreate()
  assert.equal(mode, -1)
  app.onWindowStageCreate({
    loadContent: (path, ready) => {
      loads++
      ready()
    },
    getMainWindowSync: () => main
  })
  check()
  colors = light
  app.onConfigurationUpdate()
  check()
  colors = dark
  app.onForeground()
  check()
  assert.equal(loads, 1)
  app.onWindowStageDestroy()
  const previous = bars
  colors = light
  app.onConfigurationUpdate()
  assert.equal(bars, previous)
})
