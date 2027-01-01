import React from 'react';

function getAdEndTime(ad) {
  if (!ad?.startDate) return null;
  const parts = String(ad.startDate).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;

  const [year, month, day] = parts;
  const duration = Math.max(1, Number(ad.durationDays || 1));
  return new Date(year, month - 1, day + duration - 1, 23, 59, 59, 999).getTime();
}

export function isAdActiveNow(ad) {
  if (!ad || ad.status !== 'Active' || !ad.mediaUrl) return false;
  const endTime = getAdEndTime(ad);
  if (endTime === null) return true;
  return Date.now() <= endTime;
}

const SLOT_MAP = {
  top: ['top banner'],
  bottom: ['bottom banner'],
  left: ['left sidebar'],
  right: ['right sidebar'],
  article: ['article view'],
};

export function getAdsForSlot(adsList, slot) {
  if (!Array.isArray(adsList)) return [];
  const allowed = SLOT_MAP[slot] || [];

  return adsList.filter((ad) => {
    if (!isAdActiveNow(ad)) return false;
    const p = String(ad.placement || '').trim().toLowerCase();
    if (slot === 'right' && !p) return true;
    return allowed.includes(p);
  });
}

export function getAdForSlot(adsList, slot) {
  const matches = getAdsForSlot(adsList, slot);
  return matches[0] || null;
}

export default function AdSlot({ adsList, slot, className = '' }) {
  const ads = getAdsForSlot(adsList, slot);
  if (ads.length === 0) return null;

  return (
    <div className={`space-y-3 ${className}`.trim()}>
      {ads.map((ad) => {
        const isVideo = ad.adType === 'Video';
        const isAudio = ad.adType === 'Audio';

        return (
          <aside
            key={ad.id}
            aria-label={`${slot} advertisement`}
            className={`pj-ad-slot pj-ad-slot--${slot} shadow-sm`}
          >
            <div className="px-3 pt-1.5 pb-1 flex items-center justify-between text-[10px] text-slate-400">
              <span className="font-bold uppercase tracking-wider">जाहिरात</span>
            </div>

            <div className="px-2.5 pb-2.5 flex items-center justify-center bg-slate-50/70">
              {isVideo && (
                <video
                  src={ad.mediaUrl}
                  autoPlay
                  muted
                  loop
                  playsInline
                  controls={false}
                  className="pj-ad-video"
                />
              )}

              {isAudio && (
                <div className="w-full flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                  <span className="text-xs font-bold text-slate-800 truncate">
                    Audio Ad
                  </span>
                  <audio src={ad.mediaUrl} controls className="max-w-[200px] h-8" />
                </div>
              )}

              {!isVideo && !isAudio && (
                <img
                  src={ad.mediaUrl}
                  alt={`${slot} advertisement`}
                  className="pj-ad-media mx-auto"
                />
              )}
            </div>
          </aside>
        );
      })}
    </div>
  );
}