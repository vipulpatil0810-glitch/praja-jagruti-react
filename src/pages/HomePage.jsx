import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, X, Archive } from 'lucide-react';
import { ALL_EDITIONS, TRENDING_NEWS } from '../data/editionsData';
import { useEpaper } from '../context/EpaperContext';
import AdSlot, { getAdForSlot } from '../components/AdSlot';

export default function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'main';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [searchQuery, setSearchQuery] = useState('');

  const {
    selectedDate,
    setSelectedDate,
    isTodayEdition,
    uploadedEditions,
    archiveEditions,
    getAvailableArchiveDates,
    restoreArchiveEdition,
    getEditionPages,
    adsList,
  } = useEpaper();
  const navigate = useNavigate();

  const archiveParam = searchParams.get('archive') === '1';
  const dateParam = searchParams.get('date');
  const archiveDates = getAvailableArchiveDates();

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam) setActiveTab(tabParam);
  }, [searchParams]);

  useEffect(() => {
    if (dateParam && dateParam !== selectedDate) {
      setSelectedDate(dateParam);
    }
  }, [dateParam, selectedDate, setSelectedDate]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    const next = { tab };
    if (archiveParam) next.archive = '1';
    if (selectedDate) next.date = selectedDate;
    setSearchParams(next);
  };

  const handleArchiveDateClick = (dateStr) => {
    setSelectedDate(dateStr);
    const matchingRecord = Object.values(archiveEditions).find(
      (rec) => rec.publishDate === dateStr && rec.pages?.length > 0
    );
    if (matchingRecord) {
      restoreArchiveEdition(dateStr, matchingRecord.editionId);
    }
    setSearchParams({
      tab: activeTab,
      archive: '1',
      date: dateStr,
    });
  };

  const handleClearArchiveFilter = () => {
    const next = { tab: activeTab };
    if (selectedDate) next.date = selectedDate;
    setSearchParams(next);
  };

  let filteredEditions = ALL_EDITIONS.filter((ed) => ed.category === activeTab);
  if (searchQuery.trim()) {
    const q = searchQuery.trim().toLowerCase();
    filteredEditions = ALL_EDITIONS.filter(
      (ed) =>
        ed.name.toLowerCase().includes(q) ||
        ed.state.toLowerCase().includes(q) ||
        ed.id.toLowerCase().includes(q)
    );
  }

  const archivedEditionsForSelectedDate = Object.values(archiveEditions).filter(
    (rec) => rec.publishDate === selectedDate && rec.pages?.length > 0
  );

  const showArchiveSection =
    archiveParam &&
    (archiveDates.length > 0 || archivedEditionsForSelectedDate.length > 0);

  const showLeftAd = Boolean(getAdForSlot(adsList, 'left'));
  const showRightAd = Boolean(getAdForSlot(adsList, 'right'));

  const gridColsClass =
    showLeftAd && showRightAd
      ? 'xl:grid-cols-[210px_minmax(0,1fr)_210px]'
      : showLeftAd
      ? 'xl:grid-cols-[210px_minmax(0,1fr)]'
      : showRightAd
      ? 'xl:grid-cols-[minmax(0,1fr)_210px]'
      : '';

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-4 pt-3 pb-24 bg-[#F4F5F7] space-y-3">
      <AdSlot adsList={adsList} slot="top" />

      <div className={`grid grid-cols-1 gap-3.5 items-start ${gridColsClass}`}>
        {showLeftAd && (
          <div className="hidden xl:block sticky top-[168px] self-start">
            <AdSlot adsList={adsList} slot="left" />
          </div>
        )}

        <div className="min-w-0">
          <div className="bg-white border border-slate-200 rounded-xl p-2.5 mb-3.5 shadow-sm flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'main', label: 'मुख्य आवृत्त्या (Main Editions)' },
                { id: 'maharashtra', label: 'महाराष्ट्र' },
                { id: 'supplements', label: 'पुरवण्या (Supplements)' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => handleTabChange(t.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                    activeTab === t.id
                      ? 'bg-[#DC2626] text-white'
                      : 'bg-[#F8FAFC] text-slate-700 border border-slate-200 hover:bg-red-50 hover:text-[#DC2626]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="शहर किंवा जिल्हा शोधा... (मुंबई / पुणे)"
                className="w-full pl-9 pr-8 py-1.5 text-xs bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#DC2626]"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2" />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2 text-slate-400 hover:text-[#DC2626]"
                  title="सर्च काढा"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {showArchiveSection && (
            <div className="bg-white border border-slate-200 rounded-xl px-4 py-2 mb-3.5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800 mr-1">
                  <Archive className="w-3.5 h-3.5 text-[#DC2626]" />
                  संग्रह:
                </span>
                {archiveDates.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleArchiveDateClick(d)}
                    className={`px-2.5 py-1 rounded-md text-xs font-bold border transition ${
                      d === selectedDate
                        ? 'bg-[#DC2626] text-white border-[#DC2626]'
                        : 'bg-[#F8FAFC] text-slate-700 border-slate-200 hover:border-[#DC2626]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleClearArchiveFilter}
                className="text-xs font-bold text-slate-500 hover:text-[#DC2626]"
              >
                बंद करा
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 items-start">
              {filteredEditions.length === 0 ? (
                <div className="col-span-full bg-white border border-dashed border-slate-300 rounded-xl p-8 text-center text-slate-500 text-xs font-semibold">
                  "{searchQuery}" साठी कोणतीही आवृत्ती आढळली नाही.
                </div>
              ) : (
                filteredEditions.map((ed) => {
                  const pages = getEditionPages(ed.id, selectedDate);
                  const hasUploaded = uploadedEditions[ed.id]?.length > 0;
                  const isArchivedForDate = Boolean(
                    archiveEditions[`${selectedDate}::${ed.id}`]?.pages?.length
                  );
                  const thumb = pages?.[0]?.dataUrl;

                  return (
                    <div
                      key={ed.id}
                      onClick={() => {
                        if (isArchivedForDate) {
                          restoreArchiveEdition(selectedDate, ed.id);
                        }
                        navigate(`/reader/${ed.id}`);
                      }}
                      className="group bg-white border border-slate-200 hover:border-[#DC2626] rounded-xl overflow-hidden shadow-sm hover:shadow-md transition cursor-pointer flex flex-col self-start"
                    >
                      <div className="px-3 py-2 bg-[#F8FAFC] border-b border-slate-200 text-slate-900 flex items-center justify-between gap-2">
                        <span className="text-xs font-bold truncate">{ed.name}</span>
                        {hasUploaded && isTodayEdition ? (
                          <span className="text-[10px] bg-emerald-600 text-white px-1.5 py-0.5 rounded font-bold shrink-0">
                            LIVE
                          </span>
                        ) : isArchivedForDate ? (
                          <span className="text-[10px] bg-amber-100 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded font-bold shrink-0">
                            ARCHIVE
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-500 font-semibold shrink-0">
                            {pages?.length || 0} पाने
                          </span>
                        )}
                      </div>

                      <div className="w-full h-[300px] bg-white overflow-hidden">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={ed.name}
                            loading="lazy"
                            className="w-full h-full object-cover object-top block group-hover:scale-[1.02] transition duration-200"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs text-slate-400 font-semibold">
                            उपलब्ध नाही
                          </div>
                        )}
                      </div>

                      <div className="px-3 py-2 bg-white border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-600 group-hover:text-[#DC2626]">
                        <span className="truncate">{ed.state}</span>
                        <span className="shrink-0">अंक वाचा →</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <aside className="lg:col-span-3 space-y-3.5">
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm">
                <h3 className="text-sm font-extrabold text-slate-900 pb-2 mb-2 border-b border-slate-200 flex items-center justify-between">
                  <span>आणखी शोधा</span>
                  <span className="w-2 h-2 rounded-full bg-[#DC2626]" />
                </h3>
                <ul className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                  <li>
                    <button
                      onClick={() => handleTabChange('main')}
                      className="w-full py-2 flex items-center justify-between hover:text-[#DC2626]"
                    >
                      <span>राष्ट्रीय आवृत्ती (National)</span>
                      <span>›</span>
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => handleTabChange('maharashtra')}
                      className="w-full py-2 flex items-center justify-between hover:text-[#DC2626]"
                    >
                      <span>महाराष्ट्र</span>
                      <span>›</span>
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => handleTabChange('supplements')}
                      className="w-full py-2 flex items-center justify-between hover:text-[#DC2626]"
                    >
                      <span>रविवार विशेष पुरवणी</span>
                      <span>›</span>
                    </button>
                  </li>
                </ul>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm">
                <h3 className="text-sm font-extrabold text-[#DC2626] pb-2 mb-2.5 border-b border-slate-200">
                  ट्रेंडिंग बातम्या • भारत
                </h3>
                <div className="space-y-2.5 text-xs">
                  {TRENDING_NEWS.map((item, i) => (
                    <div
                      key={i}
                      onClick={() => navigate('/reader/national')}
                      className="cursor-pointer group"
                    >
                      <span className="inline-block text-[10px] font-bold text-[#DC2626] bg-red-50 px-2 py-0.5 rounded mb-1">
                        {item.tag}
                      </span>
                      <p className="font-semibold text-slate-800 group-hover:text-[#DC2626] leading-snug">
                        {item.title}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>

        {showRightAd && (
          <div className="hidden xl:block sticky top-[168px] self-start">
            <AdSlot adsList={adsList} slot="right" />
          </div>
        )}
      </div>

      <AdSlot adsList={adsList} slot="bottom" />
    </main>
  );
}