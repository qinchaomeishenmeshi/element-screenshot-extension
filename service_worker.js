// service_worker.js

/**
 * 在指定标签页注入内容脚本并请求元素矩形
 * 通过消息传递让内容脚本定位 CSS 选择器对应元素并返回位置与尺寸
 */
async function getElementRectInTab(tabId, selector) {
  // inject content script (will do nothing if already injected)
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content_script.js']
    })
  } catch (e) {
    return { ok: false, error: 'inject failed: ' + e.message }
  }

  return new Promise((resolve) => {
    chrome.tabs.sendMessage(tabId, { action: 'getElementRect', selector }, (resp) => {
      if (chrome.runtime.lastError) {
        resolve({ ok: false, error: chrome.runtime.lastError.message })
      } else {
        resolve(resp)
      }
    })
  })
}

/**
 * 使用 OffscreenCanvas + createImageBitmap 对截图进行裁剪（兼容 Service Worker 环境）
 * 若 OffscreenCanvas 或 createImageBitmap 不可用则回退为整图 Blob 返回（不裁剪）
 */
async function cropDataUrl(dataUrl, rect) {
  // CSS 像素转位图像素
  const dpr = rect.devicePixelRatio || 1
  let sx = Math.round(rect.left * dpr)
  let sy = Math.round(rect.top * dpr)
  let sw = Math.round(rect.width * dpr)
  let sh = Math.round(rect.height * dpr)

  // OffscreenCanvas 不可用时直接回退整图
  if (typeof OffscreenCanvas === 'undefined') {
    const res = await fetch(dataUrl)
    const blob = await res.blob()
    return { fallbackFullBlob: blob }
  }

  try {
    // 在 SW 中无法使用 Image，改为 fetch + createImageBitmap
    const res = await fetch(dataUrl)
    const srcBlob = await res.blob()
    const bitmap = await createImageBitmap(srcBlob)

    // 约束裁剪窗口，避免越界
    const imgW = bitmap.width
    const imgH = bitmap.height
    sx = Math.max(0, Math.min(sx, imgW))
    sy = Math.max(0, Math.min(sy, imgH))
    sw = Math.max(1, Math.min(sw, imgW - sx))
    sh = Math.max(1, Math.min(sh, imgH - sy))

    const canvas = new OffscreenCanvas(sw, sh)
    const ctx = canvas.getContext('2d')
    ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, sw, sh)
    const blob = await canvas.convertToBlob({ type: 'image/png' })
    if (typeof bitmap.close === 'function') bitmap.close()
    return blob
  } catch (e) {
    // 任一环节失败则回退整图
    const res = await fetch(dataUrl)
    const blob = await res.blob()
    return { fallbackFullBlob: blob }
  }
}

/**
 * 将 Blob 转换为 data:URL 字符串（兼容 Service Worker 环境）
 * 优先使用 FileReader；若不可用则使用 ArrayBuffer + Base64 回退
 */
async function blobToDataURL(blob) {
  if (typeof FileReader !== 'undefined') {
    return await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onerror = () => reject(new Error('blob to dataURL failed'))
      reader.onloadend = () => resolve(reader.result)
      reader.readAsDataURL(blob)
    })
  }
  const buffer = await blob.arrayBuffer()
  let binary = ''
  const bytes = new Uint8Array(buffer)
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
  const base64 = btoa(binary)
  const type = blob.type || 'application/octet-stream'
  return `data:${type};base64,${base64}`
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && (msg.action === 'capture_current_tab' || msg.action === 'open_and_capture')) {
    ;(async () => {
      try {
        const selector = msg.selector
        // 始终使用当前活动标签页，不再打开或更新新标签页
        const tab = (await chrome.tabs.query({ active: true, currentWindow: true }))[0]
        if (!tab) {
          sendResponse({ message: '未找到当前标签页' })
          return
        }

        // get element rect from content script
        const rectResp = await getElementRectInTab(tab.id, selector)
        if (!rectResp || !rectResp.ok) {
          sendResponse({ message: '无法定位元素: ' + (rectResp?.error || '未知') })
          return
        }

        // 小延迟以确保 scrollIntoView 生效以及懒加载内容稳定
        await new Promise((r) => setTimeout(r, 300))

        // capture visible tab (as dataURL)
        const dataUrl = await new Promise((resolve, reject) => {
          // use the tab.windowId to be accurate in multi-window scenarios
          chrome.tabs.get(tab.id, (t) => {
            const winId = (t && t.windowId) || undefined
            chrome.tabs.captureVisibleTab(winId, { format: 'png' }, (dataUrl) => {
              if (chrome.runtime.lastError || !dataUrl) {
                reject(new Error(chrome.runtime.lastError?.message || 'capture failed'))
              } else {
                resolve(dataUrl)
              }
            })
          })
        })

        // crop
        const cropResult = await cropDataUrl(dataUrl, rectResp.rect)
        let blob
        if (cropResult && cropResult.fallbackFullBlob) {
          // offscreen failed: we return full image but user expects element crop — still better than nothing.
          blob = cropResult.fallbackFullBlob
        } else {
          blob = cropResult
        }

        // prepare download
        if (!blob) {
          sendResponse({ message: '生成图片失败' })
          return
        }

        const dataUrlForDownload = await blobToDataURL(blob)
        const filename = 'element_capture.png'
        chrome.downloads.download({ url: dataUrlForDownload, filename }, (downloadId) => {
          sendResponse({ message: '截图已开始下载, id=' + downloadId })
        })
      } catch (e) {
        sendResponse({ message: '错误: ' + (e && e.message ? e.message : e) })
      }
    })()

    return true // async
  }
})
