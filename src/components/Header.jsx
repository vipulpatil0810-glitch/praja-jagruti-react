import React, { useState, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { BookOpen, Calendar } from 'lucide-react';
import { CATEGORIES, MH_DIVISIONS } from '../data/editionsData';
import { useEpaper } from '../context/EpaperContext';

function formatMarathiDate(dateStr) {
  if (!dateStr) return 'गुरुवार, २४ डिसेंबर २०२६';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('mr-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export default function Header() {
  const { selectedDate, setSelectedDate, customLogo } = useEpaper();
  const [hoveredCat, setHoveredCat] = useState(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const marathiDateLabel = useMemo(
    () => formatMarathiDate(selectedDate),
    [selectedDate]
  );

  const isArchiveDate = selectedDate && selectedDate !== '2026-12-24';
  const showCustomLogo = Boolean(customLogo) && !logoFailed;

  const handleCategoryClick = (cat) => {
    setHoveredCat(null);
    if (cat.id === 'maharashtra') navigate('/maharashtra');
    else if (cat.id === 'states') navigate('/?tab=states');
    else if (cat.id === 'latest' || cat.label.includes('ताज्या')) navigate('/latest');
    else navigate('/reader/national');
  };

  return (
    <header
      onMouseLeave={() => setHoveredCat(null)}
      className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm"
    >
      {/* Top Utility Bar — fixed height (h-8) */}
      <div className="bg-[#111827] text-slate-200 text-[11px] h-8 overflow-hidden">
        <div className="max-w-7xl mx-auto h-full px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-semibold text-white truncate">{marathiDateLabel}</span>
            <span className="text-slate-600">|</span>
            <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              {isArchiveDate ? 'संग्रहित आवृत्ती' : 'ई-पेपर'}
            </span>
          </div>
          <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
            पुणे • मुंबई • राष्ट्रीय आवृत्ती
          </span>
        </div>
      </div>

      {/* Main Masthead — locked height so no vertical jump */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 shrink-0">
            <Calendar className="w-3.5 h-3.5 text-[#DC2626]" />
            <label className="text-[11px] font-semibold text-slate-600 hidden sm:inline">
              तारीख
            </label>
            <input
              type="date"
              value={selectedDate || '2026-12-24'}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-xs font-bold text-slate-900 bg-transparent focus:outline-none cursor-pointer"
            />
          </div>

          <Link
            to="/"
            className="text-center select-none flex flex-col items-center justify-center min-w-0 h-full"
          >
            {showCustomLogo ? (
              <img
                src={customLogo}
                alt="दैनिक प्रजा जागृती"
                onError={() => setLogoFailed(true)}
                className="h-12 w-auto object-contain mx-auto block"
              />
            ) : (
              <div className="leading-none">
                <span className="block text-[10px] font-extrabold tracking-wider text-slate-800 text-left">
                  दैनिक
                </span>
                <span className="font-serif text-3xl sm:text-4xl font-black tracking-tight text-[#DC2626] leading-none">
                  प्रजा जागृती
                </span>
              </div>
            )}
            <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-600 mt-0.5 border-t border-slate-200 pt-0.5 px-3">
              ई-पेपर
            </span>
          </Link>

          <button
            type="button"
            onClick={() => navigate('/reader/pune')}
            className="bg-[#DC2626] hover:bg-red-700 text-white text-xs font-bold px-3.5 py-2 rounded-md transition shadow-sm flex items-center gap-2 shrink-0 whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 text-white" />
            <span className="hidden sm:inline">आजचा अंक वाचा</span>
          </button>
        </div>
      </div>

      {/* Category Navigation Bar — fixed height (h-11) */}
      <nav className="bg-white text-slate-800 relative border-b-2 border-b-[#DC2626] h-11">
        <div className="max-w-7xl mx-auto h-full px-4 flex items-center gap-1 overflow-x-auto no-scrollbar">
          <Link
            to="/"
            className={`px-3.5 py-1.5 text-xs font-bold rounded-md transition shrink-0 whitespace-nowrap ${
              location.pathname === '/'
                ? 'bg-[#DC2626] text-white'
                : 'text-slate-700 hover:bg-red-50 hover:text-[#DC2626]'
            }`}
          >
            मुख्य पान
          </Link>

          {CATEGORIES.map((cat) => {
            if (cat.id === 'maharashtra' || cat.isMaharashtra) {
              return (
                <React.Fragment key={cat.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setHoveredCat(null)}
                    onClick={() => {
                      setHoveredCat(null);
                      navigate('/city');
                    }}
                    className="px-3.5 py-1.5 text-xs font-bold rounded-md text-slate-700 hover:bg-red-50 hover:text-[#DC2626] transition shrink-0 whitespace-nowrap"
                  >
                    शहरं
                  </button>
                  <button
                    type="button"
                    onMouseEnter={() => setHoveredCat(cat)}
                    onClick={() => handleCategoryClick(cat)}
                    className="px-3.5 py-1.5 text-xs font-bold rounded-md text-slate-700 hover:bg-red-50 hover:text-[#DC2626] transition shrink-0 whitespace-nowrap"
                  >
                    महाराष्ट्र
                  </button>
                </React.Fragment>
              );
            }

            return (
              <button
                type="button"
                key={cat.id}
                onMouseEnter={() => setHoveredCat(cat)}
                onClick={() => handleCategoryClick(cat)}
                className="px-3.5 py-1.5 text-xs font-bold rounded-md text-slate-700 hover:bg-red-50 hover:text-[#DC2626] transition shrink-0 whitespace-nowrap"
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Mega Dropdown Drawer */}
        {hoveredCat && (
          <div className="absolute left-0 right-0 top-full bg-white text-slate-900 shadow-xl border-b-2 border-[#DC2626] z-40">
            <div className="max-w-7xl mx-auto px-6 py-5">
              {hoveredCat.isMaharashtra ? (
                <div>
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-200">
                    <span className="text-sm font-extrabold text-[#DC2626]">
                      महाराष्ट्र — आवृत्त्या
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setHoveredCat(null);
                        navigate('/?tab=maharashtra');
                      }}
                      className="text-xs font-bold text-[#DC2626] hover:underline"
                    >
                      महाराष्ट्र आवृत्त्या पहा →
                    </button>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    {Object.entries(MH_DIVISIONS)
                      .filter(([div, dists]) => div !== 'सर्व विभाग' && dists.length > 0)
                      .map(([div, dists]) => (
                        <div key={div}>
                          <p className="text-xs font-extrabold text-slate-900 mb-2 pb-1 border-b border-slate-100">
                            {div}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {dists.map((d) => (
                              <button
                                type="button"
                                key={d}
                                onClick={() => {
                                  setHoveredCat(null);
                                  navigate(
                                    d === 'पुणे मेन'
                                      ? '/reader/pune'
                                      : d === 'मुंबई मेन'
                                      ? '/reader/mumbai'
                                      : `/reader/mh-${d}`
                                  );
                                }}
                                className="text-[11px] bg-[#F4F5F7] hover:bg-[#DC2626] hover:text-white px-2.5 py-1 rounded font-medium transition"
                              >
                                {d}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-sm font-extrabold text-[#DC2626] mb-3">
                    {hoveredCat.label} — विशेष विभाग
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {hoveredCat.topics.map((topic) => (
                      <button
                        type="button"
                        key={topic}
                        onClick={() => handleCategoryClick(hoveredCat)}
                        className="px-3.5 py-2 bg-[#F4F5F7] hover:bg-[#DC2626] hover:text-white rounded-lg text-xs font-bold transition"
                      >
                        {topic}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}