import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
await fs.mkdir(process.env.CAPTURES || '../scratch/', { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
const page = await browser.newPage({ viewport: { width: 1366, height: 960 } })
const errors = []
page.on('pageerror', (e) => {
  errors.push(e)
  console.error(e)
})
page.setDefaultTimeout(6500)
const button = (name, within = page) => within.getByRole('button', { name, exact: true }).first()
const hit = async (name) => button(name).click()
const get = (sel) => page.locator(sel).first()
const see = async (t) => page.getByText(t, { exact: true }).first().waitFor()
const assertNoOverflow = async () =>
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
const shot = async (name) => {
  await page.waitForTimeout(230)
  await page.screenshot({ path: (process.env.CAPTURES || '../scratch/') + name + '.png' })
}
const choose = async (sel, name) => {
  await get(sel + ' .pickBtn').click()
  await button(name, page.locator('.menu')).click()
}
try {
  await page.goto(process.env.URL || 'http://localhost:5173/')
  await see('Season scorebook')
  await assertNoOverflow()
  await get('.boundaryWheel svg').waitFor()
  await hit('Sixes 25')
  await page.locator('.boundaryWheel svg[aria-label="25 boundaries"]').waitFor()
  await hit('Pitch heatmap')
  await get('.featurePitch canvas').waitFor()
  await hit('Beehive')
  await get('.featurePitch canvas').waitFor()
  await hit('Most wickets')
  await see('Wkts')
  await get('.findPlayer input').fill('Mandhana')
  await page
    .getByRole('option', { name: /Smriti Mandhana/ })
    .first()
    .click()
  await get('.heatCell').waitFor()
  await choose('.chartTitle', 'Zone counts')
  await get('.zoneCount').waitFor()
  await get('.heatCell').focus()
  await page.keyboard.press('Enter')
  await see('Delivery details')
  await hit('Close')
  await hit('Home')
  await hit('Players')
  await page.keyboard.press('/')
  await get('.findPlayer input').fill('Virat Kohli')
  await page.keyboard.press('Enter')
  await see('165.85')
  await assertNoOverflow()
  await hit('Points')
  await choose('.chartTitle', 'Beehive')
  await shot('beehive')
  await choose('.chartTitle', 'Pitch map')
  await hit('Heatmap')
  await choose('.mapPick', 'Boundaries')
  await page.locator('[aria-label^="Wagon wheel · 98 of"]').waitFor()
  await hit('Fours')
  await page.locator('[aria-label^="Wagon wheel · 73 of"]').waitFor()
  await hit('Fours')
  await choose('.mapPick', 'All shots')
  const map = page.locator('.graphic>svg').first()
  const point = await map.evaluate((svg) => {
    const pt = svg.createSVGPoint(),
      matrix = svg.getScreenCTM(),
      can = svg.querySelector('canvas')
    const img = can.getContext('2d').getImageData(0, 0, can.width, can.height).data
    for (let y = 0; y < can.height; y += 3)
      for (let x = 0; x < can.width; x += 3) {
        const i = (y * can.width + x) * 4
        if (img[i + 3] === 255 && img[i + 2] > 225 && img[i] < 32) {
          pt.x = x / 3
          pt.y = y / 3
          const t = pt.matrixTransform(matrix)
          return { x: t.x, y: t.y }
        }
      }
  })
  await page.mouse.move(point.x, point.y)
  await get('.shotTip').waitFor()
  await page.mouse.click(point.x, point.y)
  await see('Delivery details')
  await shot('event')
  await hit('Close')
  await get('.groundPanel button[title^=Expand]').click()
  await get('.zoomPanel button:nth-of-type(2)').click()
  await see('150%')
  await hit('Close')
  await choose('.toolbar .pick:nth-of-type(5)', 'Powerplay')
  await get('.tableTop strong').getByText('215 deliveries').waitFor()
  const down = page.waitForEvent('download')
  await get('.export').click()
  const dl = await down
  const csv = await fs.readFile(await dl.path(), 'utf8')
  assert.equal(csv.split('\n').length, 216)
  await hit('Filters')
  await get('select').waitFor()
  await page.locator('label').filter({ hasText: 'Bowling type' }).locator('select').selectOption('Spin')
  await get('dialog .primary').click()
  console.log('Powerplay spin', await get('.metrics').innerText())
  await hit('Reset filters')
  await see('All competitions')
  await hit('Breakdown')
  await see('Scoring zones')
  await hit('Strategy')
  await see('Bowling strategy')
  await hit('Recent form')
  await get('.recent').waitFor()
  await hit('Bowling')
  await get('.chart').waitFor()
  await shot('bowling')
  await page.keyboard.press('/')
  await get('.findPlayer input').fill('Bumrah')
  await page
    .getByRole('option', { name: /Jasprit Bumrah/ })
    .first()
    .click()
  await see('Jasprit Bumrah')
  await see('49.0')
  await shot('bumrah')
  await hit('Matchups')
  await get('.faceoff').waitFor()
  await get('.chart').waitFor()
  await shot('matchup')
  await hit('Compare')
  await get('.duo .chart').waitFor()
  await page.locator('.duo .chart').nth(1).waitFor()
  await shot('compare')
  await choose('.mapPick', 'Boundaries')
  assert.equal(await page.locator('.mapPick .pickBtn').last().innerText(), 'Boundaries')
  await hit('Matches')
  await get('.overChart').waitFor()
  await get('.innings button:nth-child(2)').click()
  await hit('Wickets')
  await shot('match')
  await hit('Partnerships')
  await hit('Find match')
  await page.locator('dialog input').fill('2026-03-28')
  await page.locator('.results button').filter({ hasText: 'Bengaluru' }).first().click()
  await get('.innings button').getByText('201/9').waitFor()
  await get('.innings button:nth-child(2)').click()
  await get('.innings button:nth-child(2)').getByText('203/4').waitFor()
  await page.setViewportSize({ width: 390, height: 844 })
  for (const p of ['Matches', 'Compare', 'Matchups', 'Players']) {
    await hit(p)
    await get('.chart').waitFor()
    await assertNoOverflow()
    await shot('mobile' + p)
  }
  console.log('Flows passed, page errors', errors.length)
  assert.equal(errors.length, 0)
} catch (e) {
  console.log(
    await page
      .locator('body')
      .innerText()
      .then((t) => t.slice(0, 800)),
  )
  await shot('failed')
  throw e
} finally {
  await browser.close()
}
