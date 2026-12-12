// 首屏计时取证脚本（`docs/mcp/PERFORMANCE_BASELINE.md` §5.2 的采集入口）
//
// 用法（对 production 构建取证，避免 dev server 的 transform 噪声）：
//   npx vite build
//   npx vite preview --host 127.0.0.1 --port 4174 --strictPort   # 另开一个终端
//   playwright-cli run-code --filename=docs/mcp/first-paint.js
//
// 注意：playwright-cli 会把本文件整体当作 `await (<expr>)(page)` 求值，
// 因此文件必须是一个**无尾分号的箭头函数表达式**，不能是模块。
// round 0 为冷缓存，其余为暖；数值基线记录在 PERFORMANCE_BASELINE.md §5.2。
async (page) => {
  const ORIGIN = "http://127.0.0.1:4174"
  const paths = ["/cus/studio/library", "/cus/studio/gamut"]
  const runs = []
  for (let round = 0; round < 3; round++) {
    for (const path of paths) {
      await page.goto(ORIGIN + path, { waitUntil: "load" })
      await page.waitForTimeout(400)
      const m = await page.evaluate(() => {
        const n = performance.getEntriesByType("navigation")[0]
        const paint = performance.getEntriesByType("paint")
        const fcpEntry = paint.find((e) => e.name === "first-contentful-paint")
        return {
          ttfb: Math.round(n.responseStart - n.requestStart),
          dcl: Math.round(n.domContentLoadedEventEnd - n.startTime),
          load: Math.round(n.loadEventEnd - n.startTime),
          fcp: fcpEntry ? Math.round(fcpEntry.startTime) : -1,
          transfer: n.transferSize,
          resources: performance.getEntriesByType("resource").length,
        }
      })
      runs.push({ round, path, ...m })
    }
  }
  return JSON.stringify(runs)
}
