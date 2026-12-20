import { chromium } from 'playwright'
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
page.on('pageerror', (e) => console.error(e))
page.on('console', (e) => e.type() === 'error' && console.log(e.text()))
await page.goto(process.env.URL || 'http://localhost:5173/')
await page.waitForSelector('.home, .groundPanel', { timeout: 10000 })
await page.evaluate(() => document.fonts.ready)
for (const width of process.argv.slice(2).map(Number)) {
  await page.setViewportSize({ width, height: width < 500 ? 1540 : 1000 })
  await page.waitForTimeout(250)
  console.log(
    width,
    await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.querySelector('.pitch svg[aria-label]')?.getAttribute('aria-label'),
    ]),
  )
  await page.screenshot({ path: '../scratch/view' + width + '.png' })
}
await browser.close()
