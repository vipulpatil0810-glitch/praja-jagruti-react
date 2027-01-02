import React, { useState, useRef, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import {
  Download,
  ZoomIn,
  ZoomOut,
  X,
  Share2,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Printer,
  Link2,
  Check,
} from 'lucide-react';
import * as editionsData from '../data/editionsData';
import { useEpaper } from '../context/EpaperContext';
import { getAdsForSlot } from '../components/AdSlot';

const EDITION_OPTIONS = editionsData.READER_EDITIONS || editionsData.ALL_EDITIONS || [];

function loadImageWithCors(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function detectImageFormat(src = '') {
  if (/^data:image\/png/i.test(src) || /\.png(\?|$)/i.test(src)) return 'PNG';
  if (/^data:image\/webp/i.test(src) || /\.webp(\?|$)/i.test(src)) return 'WEBP';
  return 'JPEG';
}

export default function ReaderPage() {
  const { editionId = 'national' } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const {
    getEditionPages,
    selectedDate,
    customLogo,
    adsList = [],
  } = useEpaper();

  const pages = getEditionPages(editionId, selectedDate) || [];

  const [pageIdx, setPageIdx] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [clippedImage, setClippedImage] = useState(null);
  const [popupTitle, setPopupTitle] = useState('दैनिक प्रजा जागृती');
  const [activeSpotId, setActiveSpotId] = useState(null);
  const [copied, setCopied] = useState(false);
  const [showThumbGrid, setShowThumbGrid] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const imgRef = useRef(null);
  const clipRef = useRef(null);
  const openedFromQueryRef = useRef(false);

  const currentPage = pages[pageIdx] || pages[0];
  const currentEdition = (editionsData.ALL_EDITIONS || []).find((e) => e.id === editionId);
  const epaperName = currentEdition?.name || 'ई-पेपर';
  const hotspots = currentPage?.hotspots || [];

  const topBannerAds = getAdsForSlot(adsList, 'top');
  const bottomBannerAds = getAdsForSlot(adsList, 'bottom');
  const leftSidebarAds = getAdsForSlot(adsList, 'left');
  const rightSidebarAds = getAdsForSlot(adsList, 'right');
  const articlePopupAds = getAdsForSlot(adsList, 'article');

  useEffect(() => {
    const pageParam = Number(searchParams.get('page'));
    if (pageParam >= 1 && pageParam <= pages.length) {
      setPageIdx(pageParam - 1);
      setZoom(1);
    }
    openedFromQueryRef.current = false;
  }, [editionId, searchParams, pages.length]);

  const renderAdMedia = (ad, maxHeightClass = 'max-h-60') => {
    if (ad.adType === 'Video') {
      return (
        <video
          src={ad.mediaUrl}
          controls
          autoPlay
          muted
          loop
          playsInline
          className={`w-full ${maxHeightClass} object-contain rounded-lg bg-slate-900`}
        />
      );
    }
    if (ad.adType === 'Audio') {
      return (
        <div className="bg-white p-2 rounded-lg border border-slate-200 flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-800 truncate">Audio Ad</span>
          <audio src={ad.mediaUrl} controls className="max-w-[220px] h-8" />
        </div>
      );
    }
    return (
      <img
        src={ad.mediaUrl}
        alt="जाहिरात"
        className={`w-auto max-w-full ${maxHeightClass} object-contain rounded-lg mx-auto block`}
      />
    );
  };

  const renderCropCard = (cropX, cropY, cropW, cropH, titleText, fallbackSrc) => {
    const img = imgRef.current;
    if (!img || !img.naturalWidth) {
      setPopupTitle(titleText);
      setClippedImage(fallbackSrc || null);
      return;
    }

    const x = Math.max(0, cropX);
    const y = Math.max(0, cropY);
    const width = Math.min(cropW, img.naturalWidth - x);
    const height = Math.min(cropH, img.naturalHeight - y);

    if (width <= 0 || height <= 0) {
      setPopupTitle(titleText);
      setClippedImage(fallbackSrc || null);
      return;
    }

    const padding = 24;
    const headerHeight = 82;
    const footerHeight = 20;

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width) + padding * 2;
    canvas.height = Math.round(height) + headerHeight + footerHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setPopupTitle(titleText);
      setClippedImage(fallbackSrc || null);
      return;
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const finishDraw = () => {
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(padding, headerHeight - 4, width, 3);

      try {
        ctx.drawImage(
          img,
          x,
          y,
          width,
          height,
          padding,
          headerHeight + 6,
          width,
          height
        );
      } catch {
        setPopupTitle(titleText);
        setClippedImage(fallbackSrc || null);
        return;
      }

      setPopupTitle(titleText);

      try {
        setClippedImage(canvas.toDataURL('image/png'));
      } catch {
        setClippedImage(fallbackSrc || null);
      }
    };

    const drawEpaperSubtitle = () => {
      ctx.fillStyle = '#475569';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(epaperName, canvas.width / 2, 68);
    };

    const logo = new Image();
    logo.crossOrigin = 'anonymous';
    logo.onload = () => {
      const logoHeight = 40;
      const logoWidth = (logo.width / logo.height) * logoHeight;
      ctx.drawImage(logo, (canvas.width - logoWidth) / 2, 10, logoWidth, logoHeight);
      drawEpaperSubtitle();
      finishDraw();
    };
    logo.onerror = () => {
      ctx.fillStyle = '#DC2626';
      ctx.font = 'bold 26px serif';
      ctx.textAlign = 'center';
      ctx.fillText('दैनिक प्रजा जागृती', canvas.width / 2, 42);
      drawEpaperSubtitle();
      finishDraw();
    };
    logo.src = customLogo || '/praja-jagruti-logo.jpg';
  };

  const openHotspot = (spot) => {
    setActiveSpotId(spot.id);
    setCopied(false);

    const img = imgRef.current;
    const fallbackSrc = currentPage?.dataUrl || null;

    if (!img || !img.complete || !img.naturalWidth) {
      setPopupTitle(spot.title || 'निवडलेली बातमी');
      setClippedImage(fallbackSrc);
      return;
    }

    renderCropCard(
      (Number(spot.left) / 100) * img.naturalWidth,
      (Number(spot.top) / 100) * img.naturalHeight,
      (Number(spot.width) / 100) * img.naturalWidth,
      (Number(spot.height) / 100) * img.naturalHeight,
      spot.title || 'निवडलेली बातमी',
      fallbackSrc
    );
  };

  const handleMainImageLoad = () => {
    const clipId = searchParams.get('clip');
    if (!clipId || openedFromQueryRef.current || hotspots.length === 0) return;
    const match = hotspots.find((s) => String(s.id) === String(clipId));
    if (match) {
      openedFromQueryRef.current = true;
      openHotspot(match);
    }
  };

  const handleDownloadFullPdf = async () => {
    if (!pages.length || downloadingPdf) return;
    setDownloadingPdf(true);

    try {
      let pdf = null;
      let addedPages = 0;

      for (let i = 0; i < pages.length; i += 1) {
        const src = pages[i]?.dataUrl || pages[i]?.imageUrl || '';
        if (!src) continue;

        try {
          const img = await loadImageWithCors(src);
          const w = img.naturalWidth || img.width || 1240;
          const h = img.naturalHeight || img.height || 1754;
          const orientation = w > h ? 'landscape' : 'portrait';

          if (!pdf) {
            pdf = new jsPDF({
              orientation,
              unit: 'px',
              format: [w, h],
              hotfixes: ['px_scaling'],
            });
          } else {
            pdf.addPage([w, h], orientation);
          }

          pdf.addImage(img, detectImageFormat(src), 0, 0, w, h, undefined, 'FAST');
          addedPages += 1;
        } catch (pageErr) {
          console.warn(`Skipping page ${i + 1} in PDF:`, pageErr);
        }
      }

      if (!pdf || addedPages === 0) {
        alert('PDF banane ke liye koi page image load nahi ho saki.');
        return;
      }

      const datePart = selectedDate || 'edition';
      const fileName = `praja-jagruti-${editionId}-${datePart}.pdf`.replace(
        /[^a-zA-Z0-9._-]/g,
        '_'
      );
      pdf.save(fileName);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handlePrintSelectedClip = () => {
    const src = clippedImage;
    if (!src) return;

    const printWin = window.open('', '_blank', 'width=900,height=700');
    if (!printWin) {
      window.print();
      return;
    }

    const rect = clipRef.current?.getBoundingClientRect();
    const maxWidth = rect?.width ? `${Math.round(rect.width)}px` : '100%';

    printWin.document.open();
    printWin.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${popupTitle} - Print</title>
          <style>
            * { box-sizing: border-box; }
            html, body {
              margin: 0;
              padding: 12px;
              background: #ffffff;
              display: flex;
              justify-content: center;
              align-items: flex-start;
            }
            .clip-wrap {
              width: 100%;
              max-width: ${maxWidth};
              text-align: center;
            }
            img {
              max-width: 100%;
              height: auto;
              display: block;
              margin: 0 auto;
            }
            @media print {
              body { padding: 0; }
            }
          </style>
        </head>
        <body>
          <div class="clip-wrap">
            <img id="clip-img" src="${src}" alt="${popupTitle}" />
          </div>
        </body>
      </html>
    `);
    printWin.document.close();

    const finishPrint = () => {
      printWin.focus();
      printWin.print();
      printWin.close();
    };

    const targetImg = printWin.document.getElementById('clip-img');
    if (!targetImg) {
      setTimeout(finishPrint, 150);
      return;
    }
    if (targetImg.complete) {
      setTimeout(finishPrint, 150);
    } else {
      targetImg.addEventListener('load', () => setTimeout(finishPrint, 150), { once: true });
      targetImg.addEventListener('error', () => setTimeout(finishPrint, 150), { once: true });
    }
  };

  if (!currentPage) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F5F7]">
        <div className="bg-white border border-slate-200 p-8 rounded-xl shadow-sm text-center">
          <h2 className="text-xl font-bold text-slate-800">आवृत्ती उपलब्ध नाही</h2>
          <p className="text-slate-500 mt-2 text-sm">कृपया दुसरी तारीख किंवा आवृत्ती निवडा.</p>
          <button
            onClick={() => navigate('/')}
            className="mt-5 bg-[#DC2626] hover:bg-red-700 text-white px-5 py-2 rounded-lg font-bold transition"
          >
            मुख्य पानावर जा
          </button>
        </div>
      </div>
    );
  }

  const handlePrevPage = () => {
    setPageIdx((prev) => (prev > 0 ? prev - 1 : pages.length - 1));
    setZoom(1);
  };

  const handleNextPage = () => {
    setPageIdx((prev) => (prev < pages.length - 1 ? prev + 1 : 0));
    setZoom(1);
  };

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}/reader/${editionId}?page=${pageIdx + 1}${
      activeSpotId ? `&clip=${activeSpotId}` : ''
    }`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const whatsappText = `${popupTitle} — ${epaperName} ${window.location.href}`;

  if (clippedImage) {
    return (
      <section className="fixed inset-0 z-50 bg-[#F4F5F7] flex flex-col overflow-hidden">
        <div className="bg-white border-b border-slate-200 py-2.5 px-4 flex items-center justify-center relative shadow-sm">
          <div className="text-center leading-tight">
            <div className="font-serif text-2xl sm:text-3xl font-black text-[#DC2626] tracking-tight">
              प्रजा जागृती
            </div>
            <div className="text-xs font-bold text-slate-700 mt-0.5">
              {epaperName}
            </div>
          </div>
          <button
            onClick={() => setClippedImage(null)}
            className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-lg hover:bg-[#F4F5F7] text-slate-700 transition"
            title="बंद करा"
          >
            <X size={22} />
          </button>
        </div>

        <div className="bg-white border-b border-slate-200 text-slate-800 px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition"
            >
              <Share2 size={14} />
              WhatsApp
            </a>
            <button
              onClick={handleCopyLink}
              className="bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 text-slate-800 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition"
            >
              {copied ? <Check size={14} className="text-emerald-600" /> : <Link2 size={14} />}
              {copied ? 'Copied' : 'Copy Link'}
            </button>
            <a
              href={clippedImage}
              download="praja-jagruti-article.png"
              className="bg-[#DC2626] hover:bg-red-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition"
            >
              <Download size={14} />
              Download
            </a>
            <button
              type="button"
              onClick={handlePrintSelectedClip}
              className="bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 text-slate-800 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition"
            >
              <Printer size={14} />
              Print
            </button>
          </div>

          <button
            onClick={() => setClippedImage(null)}
            className="text-xs font-bold text-[#DC2626] hover:underline"
          >
            ई-पेपरवर परत जा
          </button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar p-4 sm:p-6">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-9 flex flex-col items-center gap-5 min-w-0">
              <div
                ref={clipRef}
                className="bg-white border border-slate-200 shadow-sm rounded-xl p-3 sm:p-5 max-w-4xl w-fit mx-auto overflow-hidden"
              >
                <img
                  src={clippedImage}
                  alt={popupTitle}
                  className="max-w-full max-h-[76vh] w-auto h-auto object-contain block mx-auto"
                />
              </div>

              {articlePopupAds.length > 0 && (
                <div className="max-w-xl w-full space-y-2">
                  {articlePopupAds.map((ad) => (
                    <div
                      key={ad.id}
                      className="bg-white border border-slate-200 rounded-xl p-3 text-center shadow-sm"
                    >
                      <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1.5">
                        <span className="font-bold uppercase tracking-wider">जाहिरात</span>
                      </div>
                      <div className="bg-slate-50/70 rounded-lg p-1.5">
                        {renderAdMedia(ad, 'max-h-40')}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-4">
              <h3 className="text-sm font-extrabold text-slate-900 pb-2 border-b border-slate-200">
                आणखी शोधा
              </h3>
              <ul className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                {EDITION_OPTIONS.map((ed) => (
                  <li key={ed.id}>
                    <button
                      onClick={() => {
                        setClippedImage(null);
                        setPageIdx(0);
                        setZoom(1);
                        navigate(`/reader/${ed.id}`);
                      }}
                      className="w-full py-2.5 flex items-center justify-between hover:text-[#DC2626] text-left transition"
                    >
                      <span className="truncate">{ed.name}</span>
                      <span>›</span>
                    </button>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="flex-1 flex flex-col bg-[#F4F5F7] min-h-0">
      {/* Top Toolbar */}
      <div className="bg-white border-b border-slate-200 text-slate-800 px-3 sm:px-4 py-2 shadow-sm relative z-20">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <button
              onClick={() => navigate('/')}
              className="bg-[#DC2626] hover:bg-red-700 text-white px-2.5 py-1.5 rounded-lg text-xs font-bold shrink-0 transition"
            >
              ← होम
            </button>

            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0 py-0.5">
              {pages.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setPageIdx(idx);
                    setZoom(1);
                  }}
                  className={`min-w-[28px] h-7 rounded-md text-xs font-bold shrink-0 transition ${
                    idx === pageIdx
                      ? 'bg-[#DC2626] text-white'
                      : 'bg-[#F8FAFC] hover:bg-slate-100 text-slate-700 border border-slate-200'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowThumbGrid(true)}
              className="bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 text-slate-800 px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 shrink-0 transition"
            >
              <LayoutGrid size={14} />
              <span className="hidden sm:inline">Thumbnails</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <select
              value={editionId}
              onChange={(e) => {
                setPageIdx(0);
                setZoom(1);
                navigate(`/reader/${e.target.value}`);
              }}
              className="bg-[#F8FAFC] border border-slate-200 text-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-bold w-auto min-w-[210px]"
            >
              {EDITION_OPTIONS.map((ed) => (
                <option key={ed.id} value={ed.id}>
                  {ed.name}
                </option>
              ))}
            </select>

            <button
              onClick={() => setZoom((z) => Math.max(0.7, +(z - 0.2).toFixed(2)))}
              className="p-1.5 bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 rounded-lg transition"
              title="Zoom Out"
            >
              <ZoomOut size={15} />
            </button>
            <span className="text-[11px] font-bold min-w-10 text-center text-slate-700">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(2.4, +(z + 0.2).toFixed(2)))}
              className="p-1.5 bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 rounded-lg transition"
              title="Zoom In"
            >
              <ZoomIn size={15} />
            </button>

            <button
              type="button"
              onClick={handleDownloadFullPdf}
              disabled={downloadingPdf || !pages.length}
              className="bg-[#DC2626] hover:bg-red-700 disabled:opacity-60 text-white px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 whitespace-nowrap transition"
            >
              <Download size={14} />
              <span className="hidden sm:inline">
                {downloadingPdf ? 'PDF...' : 'Download'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Top Banner Ad Slot */}
      {topBannerAds.length > 0 && (
        <div className="max-w-7xl w-full mx-auto px-3 sm:px-4 pt-3 space-y-2">
          {topBannerAds.map((ad) => (
            <div
              key={ad.id}
              className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-center shadow-sm"
            >
              <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                <span className="font-bold uppercase tracking-wider">जाहिरात</span>
              </div>
              <div className="bg-slate-50/70 rounded-lg py-1 px-2">
                {renderAdMedia(ad, 'max-h-32')}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3-Column Reader Area */}
      <div className="flex-1 flex flex-col md:flex-row max-w-7xl w-full mx-auto relative overflow-visible">
        <aside className="hidden md:flex flex-col w-36 bg-white border-r border-slate-200 p-2.5 gap-3 shrink-0">
          <div className="space-y-2.5 overflow-y-auto no-scrollbar pr-0.5 shrink-0">
            {pages.map((p, idx) => (
              <div
                key={idx}
                onClick={() => {
                  setPageIdx(idx);
                  setZoom(1);
                }}
                className={`cursor-pointer rounded-lg p-1.5 border-2 transition ${
                  idx === pageIdx
                    ? 'border-[#DC2626] bg-red-50/60'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <img
                  src={p.dataUrl}
                  alt={p.title}
                  loading="lazy"
                  className="w-full aspect-[3/4] object-cover object-top rounded border border-slate-100"
                />
                <p className="text-[10px] font-bold text-center mt-1 truncate text-slate-700">
                  पान {idx + 1}
                </p>
              </div>
            ))}
          </div>

          {leftSidebarAds.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-200">
              {leftSidebarAds.map((ad) => (
                <div
                  key={ad.id}
                  className="bg-white border border-slate-200 rounded-lg p-1.5 space-y-1 shadow-sm"
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 text-center">
                    जाहिरात
                  </p>
                  <div className="bg-slate-50/70 rounded p-1">
                    {renderAdMedia(ad, 'max-h-56')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>

        <div className="flex-1 overflow-auto no-scrollbar p-3 sm:p-4 flex justify-center items-start relative min-w-0">
          {pages.length > 1 && (
            <>
              <button
                onClick={handlePrevPage}
                className="fixed md:absolute left-2 md:left-4 top-1/2 -translate-y-1/2 z-20 bg-white/95 hover:bg-[#DC2626] hover:text-white text-slate-800 border border-slate-200 shadow-sm p-2 rounded-full transition"
                title="मागील पान"
              >
                <ChevronLeft size={20} />
              </button>
              <button
                onClick={handleNextPage}
                className="fixed md:absolute right-2 md:right-4 top-1/2 -translate-y-1/2 z-20 bg-white/95 hover:bg-[#DC2626] hover:text-white text-slate-800 border border-slate-200 shadow-sm p-2 rounded-full transition"
                title="पुढील पान"
              >
                <ChevronRight size={20} />
              </button>
            </>
          )}

          <div
            style={{
              width: zoom === 1 ? 'auto' : `${zoom * 72}%`,
              minWidth: zoom > 1 ? `${zoom * 600}px` : undefined,
            }}
            className="relative bg-white shadow-sm border border-slate-200 inline-block mx-auto transition-all duration-150 overflow-hidden"
          >
            <img
              ref={imgRef}
              src={currentPage.dataUrl}
              alt={currentPage.title}
              crossOrigin="anonymous"
              onLoad={handleMainImageLoad}
              className={
                zoom === 1
                  ? 'max-h-[82vh] max-w-full w-auto h-auto block select-none'
                  : 'w-full h-auto block select-none'
              }
              draggable="false"
            />

            {hotspots.map((spot) => (
              <div
                key={spot.id}
                onClick={() => openHotspot(spot)}
                style={{
                  left: `${spot.left}%`,
                  top: `${spot.top}%`,
                  width: `${spot.width}%`,
                  height: `${spot.height}%`,
                }}
                className="group absolute cursor-pointer border-2 border-transparent bg-transparent hover:border-[#DC2626]/70 hover:bg-red-500/10 transition-colors duration-150"
              >
                <span className="hidden group-hover:block absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-900/90 text-white text-[11px] font-semibold px-2.5 py-1 rounded whitespace-nowrap pointer-events-none shadow">
                  Click here to read article
                </span>
              </div>
            ))}
          </div>
        </div>

        {rightSidebarAds.length > 0 && (
          <aside className="hidden lg:flex flex-col gap-3 w-72 bg-white border-l border-slate-200 p-3 shrink-0 sticky top-20 self-start">
            {rightSidebarAds.map((ad) => (
              <div
                key={ad.id}
                className="bg-white border border-slate-200 rounded-lg p-2 space-y-1 shadow-sm"
              >
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 text-center">
                  जाहिरात
                </p>
                <div className="bg-slate-50/70 rounded p-1">
                  {renderAdMedia(ad, 'max-h-72')}
                </div>
              </div>
            ))}
          </aside>
        )}
      </div>

      {/* Bottom Banner Ad Slot */}
      {bottomBannerAds.length > 0 && (
        <div className="max-w-7xl w-full mx-auto px-3 sm:px-4 pb-2.5 space-y-2">
          {bottomBannerAds.map((ad) => (
            <div
              key={ad.id}
              className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-center shadow-sm"
            >
              <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                <span className="font-bold uppercase tracking-wider">जाहिरात</span>
              </div>
              <div className="bg-slate-50/70 rounded-lg py-1 px-2">
                {renderAdMedia(ad, 'max-h-32')}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Bottom Edition Strip */}
      <div className="bg-white border-t border-slate-200 px-3 py-2 overflow-x-auto no-scrollbar">
        <div className="max-w-7xl mx-auto flex items-center gap-2.5">
          {EDITION_OPTIONS.map((ed) => {
            const edPages = getEditionPages(ed.id, selectedDate) || [];
            const thumb = edPages[0]?.dataUrl;
            const active = ed.id === editionId;
            return (
              <button
                key={ed.id}
                onClick={() => {
                  setPageIdx(0);
                  setZoom(1);
                  navigate(`/reader/${ed.id}`);
                }}
                className={`shrink-0 flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition ${
                  active
                    ? 'border-[#DC2626] bg-red-50 text-[#DC2626]'
                    : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:border-slate-300'
                }`}
              >
                {thumb && (
                  <img
                    src={thumb}
                    alt={ed.name}
                    loading="lazy"
                    className="w-8 h-10 object-cover object-top rounded border border-slate-200"
                  />
                )}
                <span className="whitespace-nowrap">{ed.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Full-Screen Thumbnails Grid Popup */}
      {showThumbGrid && (
        <div
          onClick={() => setShowThumbGrid(false)}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px] z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-2xl max-w-5xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-3 bg-[#F8FAFC] border-b border-slate-200 text-slate-900 flex items-center justify-between">
              <h3 className="font-bold text-sm">
                सर्व पाने ({pages.length}) — {currentEdition?.name}
              </h3>
              <button
                onClick={() => setShowThumbGrid(false)}
                className="p-1 hover:bg-slate-200 rounded transition"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto no-scrollbar p-5 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4 bg-[#F4F5F7]">
              {pages.map((p, idx) => (
                <div
                  key={idx}
                  onClick={() => {
                    setPageIdx(idx);
                    setZoom(1);
                    setShowThumbGrid(false);
                  }}
                  className={`cursor-pointer bg-white rounded-xl p-2 border-2 shadow-sm hover:shadow-md transition ${
                    idx === pageIdx ? 'border-[#DC2626] ring-2 ring-red-100' : 'border-slate-200'
                  }`}
                >
                  <img
                    src={p.dataUrl}
                    alt={p.title}
                    loading="lazy"
                    className="w-full h-36 object-cover object-top rounded"
                  />
                  <p className="text-xs font-bold text-center mt-2 text-slate-800">
                    पान {idx + 1}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}