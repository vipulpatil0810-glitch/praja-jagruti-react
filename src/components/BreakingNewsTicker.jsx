import React, { useRef, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { TRENDING_NEWS } from '../data/editionsData';
import { useEpaper } from '../context/EpaperContext';

export default function BottomNewsTicker() {
  const trackRef = useRef(null);
  const navigate = useNavigate();
  const { getEditionPages, selectedDate } = useEpaper();
  const [isPaused, setIsPaused] = useState(false);

  const nationalThumb = getEditionPages('national', selectedDate)?.[0]?.dataUrl;
  const puneThumb = getEditionPages('pune', selectedDate)?.[0]?.dataUrl;
  const mumbaiThumb = getEditionPages('mumbai', selectedDate)?.[0]?.dataUrl;
  const thumbs = [nationalThumb, puneThumb, mumbaiThumb].filter(Boolean);

  const baseItems = Array.isArray(TRENDING_NEWS) ? TRENDING_NEWS : [];
  if (baseItems.length === 0) return null;

  // Seamless loop ke liye items duplicate kiye hain
  const items = [...baseItems, ...baseItems];

  useEffect(() => {
    const el = trackRef.current;
    if (!el || isPaused) return;

    const timer = setInterval(() => {
      const halfScroll = el.scrollWidth / 2;
      if (halfScroll <= el.clientWidth) return;

      if (el.scrollLeft + 1 >= halfScroll) {
        el.scrollLeft = 0;
      } else {
        el.scrollLeft += 1;
      }
    }, 28);

    return () => clearInterval(timer);
  }, [isPaused, items.length]);

  const scrollByAmount = (delta) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 shadow-sm"
    >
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
          ref={trackRef}
          className="flex-1 flex items-center gap-2.5 overflow-x-auto no-scrollbar"
        >
          {items.map((item, idx) => {
            const thumb = thumbs[idx % Math.max(thumbs.length, 1)];
            return (
              <button
                key={`${item.title}-${idx}`}
                type="button"
                onClick={() => navigate('/reader/national')}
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
  );
}