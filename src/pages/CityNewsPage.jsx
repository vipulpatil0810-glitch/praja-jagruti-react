import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { LATEST_NEWS_DATA } from '../data/latestNewsData';
import { useEpaper } from '../context/EpaperContext';

const CITIES = [
  'पुणे शहर',
  'मुंबई शहर',
  'नागपूर',
  'नाशिक',
  'कोल्हापूर',
  'सांगली',
  'सातारा',
  'अकोला',
  'सोलापूर',
  'अहिल्यानगर',
  'जळगाव',
];

export default function CityNewsPage() {
  const navigate = useNavigate();
  const { adsList = [] } = useEpaper();

  const allNews = (() => {
    try {
      const saved = localStorage.getItem('dpj_latest_news');
      const parsed = saved ? JSON.parse(saved) : [];
      return [...parsed, ...LATEST_NEWS_DATA];
    } catch {
      return LATEST_NEWS_DATA;
    }
  })();

  const activeAds = adsList.filter((ad) => ad.status === 'Active' && ad.mediaUrl);
  const leftAds = activeAds.filter((ad) => ad.placement === 'Left Sidebar');
  const rightAds = activeAds.filter((ad) => !ad.placement || ad.placement === 'Right Sidebar');
  const topAds = activeAds.filter((ad) => ad.placement === 'Top Banner');
  const bottomAds = activeAds.filter((ad) => ad.placement === 'Bottom Banner');

  const matchesCity = (itemCategory, city) => {
    if (itemCategory === city) return true;
    if (city === 'पुणे शहर' && itemCategory === 'पुणे मेन') return true;
    if (city === 'मुंबई शहर' && itemCategory === 'मुंबई मेन') return true;
    return false;
  };

  const renderAdMedia = (ad, maxHeightClass = 'max-h-[420px]') => {
    if (ad.adType === 'Video') {
      return <video src={ad.mediaUrl} controls autoPlay muted loop className={`w-full ${maxHeightClass} rounded`} />;
    }
    if (ad.adType === 'Audio') {
      return (
        <div className="bg-slate-50 p-2 rounded border border-slate-200">
          <p className="text-[11px] font-bold text-slate-700 mb-1 truncate">{ad.clientName}</p>
          <audio src={ad.mediaUrl} controls className="w-full h-8" />
        </div>
      );
    }
    return (
      <img
        src={ad.mediaUrl}
        alt={ad.clientName}
        className={`w-full ${maxHeightClass} object-contain rounded mx-auto`}
      />
    );
  };

  return (
    <main className="flex-1 bg-white">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-4 py-5 flex items-start gap-4">
        {/* LEFT SIDEBAR AD (sirf jab active ad hogi tabhi dikhega) */}
        {leftAds.length > 0 && (
          <aside className="hidden xl:flex flex-col gap-4 w-44 shrink-0 sticky top-20">
            {leftAds.map((ad) => (
              <div key={ad.id} className="bg-slate-50 border border-slate-200 rounded-xl p-1.5 shadow-sm">
                <p className="text-[9px] font-bold text-slate-400 uppercase text-center mb-1">जाहिरात</p>
                {renderAdMedia(ad, 'max-h-[480px]')}
              </div>
            ))}
          </aside>
        )}

        {/* CENTER: SAARE SHAHAR */}
        <div className="flex-1 min-w-0 space-y-8">
          {/* Top Banner Ad */}
          {topAds.length > 0 && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-2 shadow-sm text-center">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                जाहिरात (Sponsored)
              </p>
              {renderAdMedia(topAds[0], 'max-h-24')}
            </div>
          )}

          {/* Heading */}
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <span className="w-1.5 h-7 bg-red-700 rounded-sm inline-block" />
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">
              शहर
            </h1>
          </div>

          {CITIES.map((city) => {
            const cityNews = allNews.filter((item) => matchesCity(item.category, city));
            if (cityNews.length === 0) return null;

            return (
              <section key={city} className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <h2 className="text-lg font-extrabold text-slate-900">{city}</h2>
                  <button
                    onClick={() => navigate('/latest-news')}
                    className="text-xs font-bold text-red-700 hover:underline flex items-center gap-0.5"
                  >
                    पुढे वाचा <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {cityNews.map((item) => (
                    <article
                      key={item.id}
                      onClick={() => navigate(`/news/${item.id}`)}
                      className="cursor-pointer group space-y-2"
                    >
                      <div className="overflow-hidden rounded-lg border border-slate-200 aspect-[16/10] bg-slate-100">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                      </div>
                      <p className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-red-700 leading-snug">
                        <span className="text-red-700 mr-1">{city} :</span>
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-400">{item.date}</p>
                    </article>
                  ))}
                </div>
              </section>
            );
          })}

          {/* Bottom Banner Ad */}
          {bottomAds.length > 0 && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 shadow-sm text-center mt-6">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                जाहिरात (Sponsored)
              </p>
              {renderAdMedia(bottomAds[0], 'max-h-56')}
            </div>
          )}
        </div>

        {/* RIGHT SIDEBAR AD (sirf jab active ad hogi tabhi dikhega) */}
        {rightAds.length > 0 && (
          <aside className="hidden lg:flex flex-col gap-4 w-60 shrink-0 sticky top-20">
            {rightAds.map((ad) => (
              <div key={ad.id} className="bg-slate-50 border border-slate-200 rounded-xl p-1.5 shadow-sm">
                <p className="text-[9px] font-bold text-slate-400 uppercase text-center mb-1">जाहिरात</p>
                {renderAdMedia(ad, 'max-h-[480px]')}
              </div>
            ))}
          </aside>
        )}
      </div>
    </main>
  );
}