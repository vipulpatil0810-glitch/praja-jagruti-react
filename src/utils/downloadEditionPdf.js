import { jsPDF } from 'jspdf';

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function detectFormat(src) {
  if (/^data:image\/png/i.test(src) || /\.png(\?|$)/i.test(src)) return 'PNG';
  if (/^data:image\/webp/i.test(src) || /\.webp(\?|$)/i.test(src)) return 'WEBP';
  return 'JPEG';
}

export async function downloadEditionPdf({ pages, editionLabel = 'national', publishDate = 'edition' }) {
  if (!Array.isArray(pages) || pages.length === 0) {
    throw new Error('No pages available to download.');
  }

  let pdf = null;

  for (let i = 0; i < pages.length; i += 1) {
    const src = pages[i]?.dataUrl || pages[i]?.imageUrl || '';
    if (!src) continue;

    const img = await loadImage(src);
    const widthPx = img.naturalWidth || img.width || 1240;
    const heightPx = img.naturalHeight || img.height || 1754;
    const orientation = widthPx > heightPx ? 'landscape' : 'portrait';

    if (!pdf) {
      pdf = new jsPDF({
        orientation,
        unit: 'px',
        format: [widthPx, heightPx],
        hotfixes: ['px_scaling'],
      });
    } else {
      pdf.addPage([widthPx, heightPx], orientation);
    }

    pdf.addImage(img, detectFormat(src), 0, 0, widthPx, heightPx, undefined, 'FAST');
  }

  if (!pdf) {
    throw new Error('Could not load any page images for PDF.');
  }

  const safeName = `praja-jagruti-${editionLabel}-${publishDate}.pdf`.replace(/[^a-zA-Z0-9._-]/g, '_');
  pdf.save(safeName);
}