// Capture only the right-hand workbench panel. Never include the host app's
// left workspace/conversation sidebar in repository screenshots.
export async function captureRightWorkbench(page, path) {
  const root = await page.$('.bw')
  if (root) {
    const box = await root.boundingBox()
    if (box && box.width > 0 && box.height > 0) {
      await root.screenshot({ path })
      return
    }
  }
  const viewport = page.viewport() || { width: 1440, height: 900 }
  const x = Math.min(274, Math.max(0, viewport.width - 1))
  await page.screenshot({
    path,
    clip: {
      x,
      y: 0,
      width: Math.max(1, viewport.width - x),
      height: Math.max(1, viewport.height),
    },
  })
}
