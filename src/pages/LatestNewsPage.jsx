import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flame, ChevronRight, ChevronLeft, X, ExternalLink } from 'lucide-react';
import { LATEST_NEWS_DATA } from '../data/latestNewsData';

const CATEGORIES = [
  'सर्व',
  'राष्ट्रीय',
  'राजकारण',
  'महाराष्ट्र',
  'मुंबई मेन',
  'पुणे मेन',
];

export default function LatestNewsPage() {
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState('सर्व');

  // प्रजा Shorts Popup Slider State
  const [isShortsOpen, setIsShortsOpen] = useState(false);
  const [shortsIndex, setShortsIndex] = useState(0);

  const allNews = (() => {
    try {
      const saved = localStorage.getItem('dpj_latest_news');
      const hidden = JSON.parse(localStorage.getItem('dpj_hidden_news_ids') || '[]');
      const parsed = saved ? JSON.parse(saved) : [];
      const defaults = LATEST_NEWS_DATA.filter((item) => !hidden.includes(item.id));
      return [...parsed, ...defaults];
    } catch {
      return LATEST_NEWS_DATA;
    }
  })();

  const filteredNews =
    activeCategory === 'सर्व'
      ? allNews
      : allNews.filter((item) => item.category === activeCategory);

  const leadNews = filteredNews.slice(0, 2);
  const gridNews = filteredNews.slice(2);

  // Shorts ke liye top 10 news
  const shortsList = allNews.slice(0, 10);
  const activeShort = shortsList[shortsIndex];

  const openShorts = () => {
    if (shortsList.length === 0) return;
    setShortsIndex(0);
    setIsShortsOpen(true);
  };

  const handlePrevShort = () => {
    setShortsIndex((prev) => (prev === 0 ? shortsList.length - 1 : prev - 1));
  };

  const handleNextShort = () => {
    setShortsIndex((prev) => (prev === shortsList.length - 1 ? 0 : prev + 1));
  };

  return (
    <main className="flex-1 bg-white">
      <div className="max-w-7xl mx-auto px-4 py-5 space-y-6">
        {/* Breadcrumb */}
        <div className="text-xs text-slate-500 flex items-center gap-1.5">
          <button onClick={() => navigate('/')} className="hover:text-red-700 font-semibold">
            होम
          </button>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-slate-800 font-bold">ताज्या बातम्या</span>
        </div>

        {/* Section Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2.5">
            <span className="w-1.5 h-7 bg-red-700 rounded-sm inline-block" />
            ताज्या बातम्या (Latest News)
          </h1>

          {/* Category Filter Chips */}
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                  activeCategory === cat
                    ? 'bg-red-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Top 2 Lead News Cards */}
        {filteredNews.length === 0 ? (
          <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-10 text-center text-xs font-semibold text-slate-500">
            या विभागात सध्या कोणतीही ताजी बातमी उपलब्ध नाही.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {leadNews.map((item) => (
              <article
                key={item.id}
                onClick={() => navigate(`/news/${item.id}`)}
                className="cursor-pointer group space-y-2.5"
              >
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 aspect-video">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                </div>
                <p className="text-sm sm:text-base font-extrabold text-slate-900 group-hover:text-red-700 leading-snug">
                  <span className="text-red-700 mr-1.5">{item.category} :</span>
                  {item.title}
                </p>
                <p className="text-xs text-slate-500 line-clamp-2">{item.summary}</p>
              </article>
            ))}
          </div>
        )}

        {/* प्रजा Shorts Strip — Click to Open Slider Popup */}
        <div
          onClick={openShorts}
          className="bg-slate-50 border border-slate-200 hover:border-red-300 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 cursor-pointer transition"
        >
          <div className="flex items-center gap-3">
            <div className="bg-red-700 text-white px-3 py-2 rounded-lg font-black text-sm flex items-center gap-1.5 shrink-0">
              <Flame className="w-4 h-4" />
              प्रजा Shorts
            </div>
            <p className="text-xs sm:text-sm font-bold text-slate-800">
              ३० सेकंदांत वाचा आजच्या सर्वात मोठ्या घडामोडी आणि ताज्या बातम्या!
            </p>
          </div>
          {shortsList.length > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openShorts();
              }}
              className="text-xs font-extrabold text-red-700 border border-red-700 hover:bg-red-700 hover:text-white px-4 py-2 rounded-lg transition"
            >
              सर्व वाचा →
            </button>
          )}
        </div>

        {/* 4-Column News Grid */}
        {gridNews.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-2">
            {gridNews.map((item) => (
              <article
                key={item.id}
                onClick={() => navigate(`/news/${item.id}`)}
                className="cursor-pointer group space-y-2 border-b sm:border-b-0 border-slate-100 pb-4 sm:pb-0"
              >
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-100 aspect-[16/10]">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                </div>
                <p className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-red-700 leading-snug">
                  <span className="text-red-700 mr-1">{item.category} :</span>
                  {item.title}
                </p>
                <p className="text-[11px] text-slate-400">{item.date}</p>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* प्रजा Shorts Quick News Slider Modal */}
      {isShortsOpen && activeShort && (
        <div
          onClick={() => setIsShortsOpen(false)}
          className="fixed inset-0 bg-slate-900/80 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl flex flex-col"
          >
            {/* Modal Top Bar */}
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="bg-red-600 text-white px-2 py-0.5 rounded text-xs font-black flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5" />
                  प्रजा Shorts
                </span>
                <span className="text-xs text-slate-300 font-bold">
                  {shortsIndex + 1} / {shortsList.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsShortsOpen(false)}
                className="text-slate-300 hover:text-white p-1 rounded-lg"
                title="बंद करा"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Image */}
            <div className="aspect-video bg-slate-100 overflow-hidden relative">
              <img
                src={activeShort.image}
                alt={activeShort.title}
                className="w-full h-full object-cover"
              />
              <span className="absolute top-3 left-3 bg-red-700 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow">
                {activeShort.category}
              </span>
            </div>

            {/* Content */}
            <div className="p-5 space-y-3">
              <h2 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                {activeShort.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {activeShort.summary}
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-[11px] text-slate-400 font-semibold">
                  {activeShort.date}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsShortsOpen(false);
                    navigate(`/news/${activeShort.id}`);
                  }}
                  className="text-xs font-extrabold text-red-700 hover:underline flex items-center gap-1"
                >
                  पूर्ण बातमी वाचा
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Prev / Next Controls */}
            <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handlePrevShort}
                className="flex-1 py-2.5 px-3 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-bold text-xs rounded-xl flex items-center justify-center gap-1 transition"
              >
                <ChevronLeft className="w-4 h-4" />
                मागील
              </button>
              <button
                type="button"
                onClick={handleNextShort}
                className="flex-1 py-2.5 px-3 bg-red-700 hover:bg-red-800 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1 transition"
              >
                पुढील
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}