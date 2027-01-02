import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initializeMiniAppMode, syncTelegramColors } from '../src/shared/lib/telegram/index.ts'

test('native panels use the effective sidebar and main background, not each other', async () => {
    const calls = []
    let supports = () => true
    let nav = '#f9e3dc'
    let bg = '#fbe9e1'
    let shell = {}
    const host = {
        initData: 'fixture-only',
        isVersionAtLeast: version => supports(version),
        setHeaderColor: color => calls.push(['header', color]),
        setBackgroundColor: color => calls.push(['background', color]),
        setBottomBarColor: color => calls.push(['bottom', color]),
    }
    const root = { dataset: {} }
    globalThis.window = { Telegram: { WebApp: host }, location: { hash: '', search: '' } }
    globalThis.sessionStorage = { getItem: () => null, setItem: () => {} }
    globalThis.document = { documentElement: root, querySelector: () => shell }
    globalThis.getComputedStyle = element => ({
        getPropertyValue: name => element === root
            ? ({ '--color-bg': bg, '--color-navigation': nav }[name] ?? '')
            : name === '--nav-bg' ? nav : '',
    })
    try {
        initializeMiniAppMode()
        for (const [main, side] of [
            ['#fbe9e1', '#f9e3dc'], ['#5d4580', '#4b1f4b'],
            ['#291d34', '#281c33'], ['#2c1725', '#351c2d'],
        ]) {
            bg = main
            nav = side
            calls.length = 0
            await syncTelegramColors()
            assert.deepEqual(calls, [['header', side], ['background', main], ['bottom', main]])
        }
        // Login screen has no shell; semantic palette still matches navigation.
        shell = null
        calls.length = 0
        await syncTelegramColors()
        assert.deepEqual(calls, [['header', nav], ['background', bg], ['bottom', bg]])
        // Older Telegram version must not call unsupported methods.
        supports = v => v === '6.1'
        calls.length = 0
        await syncTelegramColors()
        assert.deepEqual(calls, [['background', bg]])
        supports = () => true
        delete host.setBottomBarColor
        calls.length = 0
        await syncTelegramColors()
        assert.deepEqual(calls, [['header', nav], ['background', bg]])
        // A regular browser and miniapp preview cannot update the native host.
        delete globalThis.window.Telegram
        globalThis.window.location.search = '?miniapp=1'
        initializeMiniAppMode()
        calls.length = 0
        await syncTelegramColors()
        assert.deepEqual(calls, [])
    } finally {
        for (const key of ['window', 'sessionStorage', 'document', 'getComputedStyle']) delete globalThis[key]
    }
})
