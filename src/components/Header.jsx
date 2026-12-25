import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
  const navigate = useNavigate();

  const marathiDateLabel = useMemo(
    () => formatMarathiDate(selectedDate),
    [selectedDate]
  );

  const isArchiveDate = selectedDate && selectedDate !== '2026-12-24';

  const handleCategoryClick = (cat) => {
    setHoveredCat(null);
    if (cat.id === 'maharashtra') navigate('/maharashtra');
    else if (cat.id === 'states') navigate('/?tab=states');
    else if (cat.id === 'latest' || cat.label.includes('ताज्या')) navigate('/latest');
    else navigate('/reader/national');
  };

  return (
    <header className="bg-white border-b border-slate-200 overflow-x-hidden">
      {/* Top Utility Bar */}
      <div className="bg-[#F8FAFC] text-slate-700 text-xs border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-semibold text-slate-800 truncate">{marathiDateLabel}</span>
            <span className="hidden sm:inline text-slate-300">|</span>
            <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {isArchiveDate ? 'संग्रहित आवृत्ती (Archive)' : 'अखिल भारतीय डिजिटल ई-पेपर'}
            </span>
          </div>
          <span className="text-[11px] text-slate-500 hidden sm:inline whitespace-nowrap">
            पुणे • मुंबई • राष्ट्रीय आवृत्ती
          </span>
        </div>
      </div>

      {/* Main Masthead */}
      <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 bg-[#F8FAFC] border border-slate-200 rounded-lg px-3 py-2 shrink-0">
          <Calendar className="w-4 h-4 text-[#DC2626]" />
          <label className="text-xs font-semibold text-slate-600">तारीख:</label>
          <input
            type="date"
            value={selectedDate || '2026-12-24'}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="text-xs font-bold text-slate-900 bg-transparent focus:outline-none cursor-pointer"
          />
        </div>

        <Link to="/" className="text-center select-none flex flex-col items-center min-w-0">
          {customLogo ? (
            <img
              src={customLogo}
              alt="दैनिक प्रजा जागृती"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                e.currentTarget.nextElementSibling.style.display = 'block';
              }}
              className="h-14 sm:h-16 md:h-20 w-auto object-contain mx-auto"
            />
          ) : null}
          <div style={{ display: customLogo ? 'none' : 'block' }}>
            <span className="block text-xs font-extrabold text-slate-900 text-left">दैनिक</span>
            <span className="font-serif text-4xl md:text-5xl font-black tracking-tight text-[#DC2626] leading-none">
              प्रजा जागृती
            </span>
          </div>
          <p className="text-[10px] sm:text-xs font-semibold tracking-widest text-slate-500 mt-1">
            अखिल भारतीय डिजिटल ई-पेपर • राष्ट्रप्रथम
          </p>
        </Link>

        <button
          onClick={() => navigate('/reader/pune')}
          className="bg-[#DC2626] hover:bg-red-700 text-white text-xs font-bold px-4 py-2.5 rounded-lg transition shadow-sm flex items-center gap-2 shrink-0 whitespace-nowrap"
        >
          <BookOpen className="w-4 h-4 text-white" />
          आजचा अंक वाचा
        </button>
      </div>

      {/* Category Navigation Bar */}
      <nav
        className="bg-white text-slate-800 relative border-t border-slate-100 border-b-2 border-b-[#DC2626]"
        onMouseLeave={() => setHoveredCat(null)}
      >
        <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 overflow-x-auto py-1">
          <Link
            to="/"
            className="px-3.5 py-2 text-xs font-bold rounded-md bg-[#DC2626] hover:bg-red-700 text-white transition shrink-0 whitespace-nowrap"
          >
            मुख्य पान
          </Link>

          {CATEGORIES.map((cat) => {
            if (cat.id === 'maharashtra' || cat.isMaharashtra) {
              return (
                <React.Fragment key={cat.id}>
                  <button
                    onMouseEnter={() => setHoveredCat(null)}
                    onClick={() => {
                      setHoveredCat(null);
                      navigate('/city');
                    }}
                    className="px-3.5 py-2 text-xs font-bold rounded-md text-slate-700 hover:bg-red-50 hover:text-[#DC2626] transition shrink-0 whitespace-nowrap"
                  >
                    शहरं
                  </button>
                  <button
                    onMouseEnter={() => setHoveredCat(cat)}
                    onClick={() => handleCategoryClick(cat)}
                    className="px-3.5 py-2 text-xs font-bold rounded-md text-slate-700 hover:bg-red-50 hover:text-[#DC2626] transition shrink-0 whitespace-nowrap"
                  >
                    महाराष्ट्र
                  </button>
                </React.Fragment>
              );
            }

            return (
              <button
                key={cat.id}
                onMouseEnter={() => setHoveredCat(cat)}
                onClick={() => handleCategoryClick(cat)}
                className="px-3.5 py-2 text-xs font-bold rounded-md text-slate-700 hover:bg-red-50 hover:text-[#DC2626] transition shrink-0 whitespace-nowrap"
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