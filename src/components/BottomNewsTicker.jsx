import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, X, ArrowUpRight } from 'lucide-react';
import { TRENDING_NEWS } from '../data/editionsData';
import { useEpaper } from '../context/EpaperContext';

export default function BottomNewsTicker() {
  const scrollWrapRef = useRef(null);
  const navigate = useNavigate();
  const { getEditionPages, selectedDate, tickerNews = [] } = useEpaper();
  const [isPaused, setIsPaused] = useState(false);
  const [selectedNews, setSelectedNews] = useState(null);
  const [manualOffset, setManualOffset] = useState(0);

  const nationalThumb = getEditionPages('national', selectedDate)?.[0]?.dataUrl;
  const puneThumb = getEditionPages('pune', selectedDate)?.[0]?.dataUrl;
  const mumbaiThumb = getEditionPages('mumbai', selectedDate)?.[0]?.dataUrl;
  const fallbackThumbs = [nationalThumb, puneThumb, mumbaiThumb].filter(Boolean);

  const baseItems = tickerNews.length > 0 ? tickerNews : TRENDING_NEWS;
  if (!Array.isArray(baseItems) || baseItems.length === 0) return null;

  const loopItems = [...baseItems, ...baseItems];
  const tickerPaused = isPaused || Boolean(selectedNews);

  const scrollByAmount = (delta) => {
    setManualOffset((prev) => prev - delta);
  };

  return (
    <>
      <div
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 shadow-sm"
      >
        <style>{`
          @keyframes pjTickerScroll {
            0% { transform: translate3d(0, 0, 0); }
            100% { transform: translate3d(-50%, 0, 0); }
          }
          .pj-ticker-track {
            display: flex;
            width: max-content;
            animation: pjTickerScroll 28s linear infinite;
            will-change: transform;
          }
          .pj-ticker-track.is-paused {
            animation-play-state: paused;
          }
          .pj-ticker-viewport::-webkit-scrollbar {
            display: none;
          }
        `}</style>

        <div className="max-w-7xl mx-auto px-2 py-1.5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollByAmount(-360)}
            className="p-1.5 rounded-lg bg-[#F8FAFC] border border-slate-200 text-slate-700 hover:border-[#DC2626] hover:text-[#DC2626] shrink-0"
            title="मागे"
          >
            <ChevronLeft size={16} />
          </button>

          <div
            ref={scrollWrapRef}
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            className="pj-ticker-viewport flex-1 overflow-hidden"
          >
            <div
              style={{ transform: manualOffset ? `translateX(${manualOffset}px)` : undefined }}
              className={`pj-ticker-track gap-2.5 ${tickerPaused ? 'is-paused' : ''}`}
            >
              {loopItems.map((item, idx) => {
                const thumb =
                  item.imageUrl || fallbackThumbs[idx % Math.max(fallbackThumbs.length, 1)];
                const targetEdition = item.editionId || 'national';

                return (
                  <button
                    key={`${item.id || item.title}-${idx}`}
                    type="button"
                    onClick={() =>
                      setSelectedNews({
                        ...item,
                        thumb,
                        editionId: targetEdition,
                      })
                    }
                    className="shrink-0 w-64 sm:w-72 bg-[#F8FAFC] hover:bg-red-50/60 border border-slate-200 hover:border-[#DC2626]/50 rounded-lg p-1.5 flex items-center gap-2.5 text-left transition"
                  >
                    {thumb && (
                      <img
                        src={thumb}
                        alt={item.title}
                        className="w-12 h-12 object-cover object-top rounded border border-slate-200 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold text-[#DC2626] block leading-none mb-1">
                        {item.tag || 'ताज्या बातम्या'}
                      </span>
                      <p className="text-[11px] font-semibold text-slate-800 line-clamp-2 leading-tight">
                        {item.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => scrollByAmount(360)}
            className="p-1.5 rounded-lg bg-[#F8FAFC] border border-slate-200 text-slate-700 hover:border-[#DC2626] hover:text-[#DC2626] shrink-0"
            title="पुढे"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Short News Detail Popup */}
      {selectedNews && (
        <div
          onClick={() => setSelectedNews(null)}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl"
          >
            <div className="px-4 py-3 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#DC2626]">
                {selectedNews.tag || 'ताज्या बातम्या'}
              </span>
              <button
                type="button"
                onClick={() => setSelectedNews(null)}
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-700"
                title="बंद करा"
              >
                <X size={18} />
              </button>
            </div>

            {selectedNews.thumb && (
              <div className="bg-[#F4F5F7] p-3 border-b border-slate-200">
                <img
                  src={selectedNews.thumb}
                  alt={selectedNews.title}
                  className="w-full max-h-64 object-contain rounded-lg bg-white mx-auto"
                />
              </div>
            )}

            <div className="p-5 space-y-3">
              <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                {selectedNews.title}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                {selectedNews.details ||
                  selectedNews.summary ||
                  'या बातमीचा सविस्तर तपशील संबंधित ई-पेपर आवृत्तीमध्ये उपलब्ध आहे.'}
              </p>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedNews(null)}
                  className="px-3.5 py-2 rounded-lg text-xs font-bold bg-[#F8FAFC] border border-slate-200 text-slate-700 hover:bg-slate-100"
                >
                  बंद करा
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedNews.editionId || 'national';
                    setSelectedNews(null);
                    navigate(`/reader/${target}`);
                  }}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-[#DC2626] hover:bg-red-700 text-white inline-flex items-center gap-1.5"
                >
                  आवृत्ती वाचा
                  <ArrowUpRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}