export function canvasToCompressedDataUrl(canvas, maxWidth = 1100, quality = 0.58) {
  const scale = canvas.width > maxWidth ? maxWidth / canvas.width : 1;
  const targetCanvas = document.createElement('canvas');
  targetCanvas.width = Math.max(1, Math.round(canvas.width * scale));
  targetCanvas.height = Math.max(1, Math.round(canvas.height * scale));

  const ctx = targetCanvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetCanvas.width, targetCanvas.height);
  ctx.drawImage(canvas, 0, 0, targetCanvas.width, targetCanvas.height);

  return targetCanvas.toDataURL('image/jpeg', quality);
}

export function getPagesPayloadBytes(pages = []) {
  return new TextEncoder().encode(JSON.stringify(pages)).length;
}

export async function renderPdfToCompressedPages(pdfDoc, options = {}) {
  const {
    maxTotalBytes = 5_200_000,
    profiles = [
      { renderScale: 1.4, maxWidth: 1150, quality: 0.62 },
      { renderScale: 1.25, maxWidth: 1000, quality: 0.52 },
      { renderScale: 1.1, maxWidth: 850, quality: 0.42 },
    ],
  } = options;

  let lastPages = [];

  for (const profile of profiles) {
    const pages = [];

    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum += 1) {
      const page = await pdfDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale: profile.renderScale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);

      const context = canvas.getContext('2d');
      await page.render({ canvasContext: context, viewport }).promise;

      const dataUrl = canvasToCompressedDataUrl(canvas, profile.maxWidth, profile.quality);
      pages.push({
        pageNumber: pageNum,
        title: `Page ${pageNum}`,
        dataUrl,
        hotspots: [],
      });

      canvas.width = 0;
      canvas.height = 0;
    }

    lastPages = pages;
    if (getPagesPayloadBytes(pages) <= maxTotalBytes) {
      return pages;
    }
  }

  return lastPages;
}