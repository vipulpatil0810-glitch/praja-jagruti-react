import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ALL_EDITIONS } from '../data/editionsData';

const EpaperContext = createContext();

const DEFAULT_LOGO_PATH = '/praja-jagruti-logo.jpg';
const TODAY_ISO = '2026-12-24';

const DEFAULT_BREAKING_NEWS = [
  'ब्रेकिंग: दैनिक प्रजा जागृतीचा आजचा विशेष अंक प्रसिद्ध; मुंबई व पुणे आवृत्त्या उपलब्ध!',
  'महाराष्ट्र: राज्यातील कृषी व हवामान सल्ला केंद्रांचे आधुनिकीकरण सुरू.',
  'राष्ट्रीय: डिजिटल पायाभूत सुविधांना नवा वेग, ई-गव्हर्नन्सचा विस्तार.',
];

function openDatabase() {
  return new Promise((resolve) => {
    const req = indexedDB.open('DainikPrajaJagrutiDB', 1);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('store')) {
        db.createObjectStore('store');
      }
    };
    req.onsuccess = (e) => resolve(e.target.result);
    req.onerror = () => resolve(null);
  });
}

function makeArchiveKey(dateStr, editionId) {
  return `${dateStr || TODAY_ISO}::${editionId}`;
}

function generateSamplePage(editionName, pageNum, sectionTitle, dateStr) {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 1280;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 900, 1280);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, 852, 1232);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(40, 36, 820, 130);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 26px "Noto Serif Devanagari", serif';
  ctx.textAlign = 'left';
  ctx.fillText('दैनिक', 235, 72);

  ctx.fillStyle = '#DC2626';
  ctx.font = '900 76px "Noto Serif Devanagari", serif';
  ctx.textAlign = 'center';
  ctx.fillText('प्रजा जागृती', 450, 144);

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(40, 174, 820, 36);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${editionName}  •  पान ${pageNum} (${sectionTitle})  •  ${dateStr}`, 450, 198);

  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'left';
  ctx.font = 'bold 34px "Noto Serif Devanagari", serif';
  ctx.fillText('देशाच्या विकासात नागरिकांचा सक्रिय सहभाग महत्त्वाचा', 48, 260);

  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(48, 285, 520, 290);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(48, 285, 520, 290);
  ctx.fillStyle = '#64748B';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('मुख्य छायाचित्र (Demo Preview)', 308, 435);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#334155';
  for (let col = 0; col < 3; col++) {
    const x = 48 + col * 275;
    const startY = col < 2 ? 605 : 290;
    for (let y = startY; y < 1210; y += 24) {
      ctx.fillRect(x, y, 250, 10);
    }
  }
  return canvas.toDataURL('image/png');
}

export function EpaperProvider({ children }) {
  const [selectedDate, setSelectedDate] = useState('2026-12-18');
  const [uploadedEditions, setUploadedEditions] = useState({});
  const [archiveEditions, setArchiveEditions] = useState({});
  const [uploadHistory, setUploadHistory] = useState([]);
  const [customLogo, setCustomLogo] = useState(DEFAULT_LOGO_PATH);
  const [breakingNews, setBreakingNews] = useState(DEFAULT_BREAKING_NEWS);
  const [tickerNews, setTickerNews] = useState(() => {
    try {
      const saved = localStorage.getItem('dpj_ticker_news');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [adsList, setAdsList] = useState([]);

  const persistValue = async (key, value) => {
    const db = await openDatabase();
    if (!db) return;
    const tx = db.transaction('store', 'readwrite');
    tx.objectStore('store').put(value, key);
  };

  // Load Local IndexedDB
  useEffect(() => {
    openDatabase().then((db) => {
      if (!db) return;
      const tx = db.transaction('store', 'readonly');
      const store = tx.objectStore('store');

      const reqEd = store.get('uploadedEditions');
      const reqArch = store.get('archiveEditions');
      const reqHist = store.get('uploadHistory');
      const reqLogo = store.get('customLogo');
      const reqNews = store.get('breakingNews');
      const reqTicker = store.get('tickerNews');
      const reqAds = store.get('adsList');

      let loadedArchive = null;
      let loadedEditions = null;

      const tryBackfill = () => {
        if (!loadedEditions || !loadedArchive) return;
        if (Object.keys(loadedArchive).length > 0) return;

        const backfilled = {};
        Object.entries(loadedEditions).forEach(([editionId, pages]) => {
          if (Array.isArray(pages) && pages.length > 0) {
            const key = makeArchiveKey('2026-12-18', editionId);
            backfilled[key] = {
              editionId,
              publishDate: '2026-12-18',
              pages,
              updatedAt: Date.now(),
            };
          }
        });

        if (Object.keys(backfilled).length > 0) {
          setArchiveEditions(backfilled);
          persistValue('archiveEditions', backfilled);
        }
      };

      reqEd.onsuccess = () => {
        loadedEditions = reqEd.result || {};
        if (reqEd.result) setUploadedEditions(reqEd.result);
        tryBackfill();
      };

      reqArch.onsuccess = () => {
        loadedArchive = reqArch.result || {};
        if (reqArch.result) setArchiveEditions(reqArch.result);
        tryBackfill();
      };

      reqHist.onsuccess = () => reqHist.result && setUploadHistory(reqHist.result);
      reqLogo.onsuccess = () => reqLogo.result && setCustomLogo(reqLogo.result);
      reqNews.onsuccess = () =>
        reqNews.result?.length > 0 && setBreakingNews(reqNews.result);
      reqTicker.onsuccess = () => {
        if (Array.isArray(reqTicker.result)) {
          setTickerNews(reqTicker.result);
          try {
            localStorage.setItem('dpj_ticker_news', JSON.stringify(reqTicker.result));
          } catch {}
        }
      };
      reqAds.onsuccess = () => reqAds.result && setAdsList(reqAds.result);
    });
  }, []);

  const saveEditionPages = (editionId, pages, meta = null) => {
    const publishDate = meta?.publishDate || selectedDate || TODAY_ISO;
    const archiveKey = makeArchiveKey(publishDate, editionId);

    setUploadedEditions((prev) => {
      const updated = { ...prev, [editionId]: pages };
      persistValue('uploadedEditions', updated);
      return updated;
    });

    setArchiveEditions((prev) => {
      const updatedArchive = {
        ...prev,
        [archiveKey]: {
          editionId,
          publishDate,
          pages,
          updatedAt: Date.now(),
        },
      };
      persistValue('archiveEditions', updatedArchive);
      return updatedArchive;
    });

    if (meta) {
      const ed = ALL_EDITIONS.find((e) => e.id === editionId);
      const entry = {
        id: Date.now(),
        editionId,
        editionName: ed?.name || editionId,
        fileName: meta.fileName,
        fileType: meta.fileType,
        pageCount: pages.length,
        publishDate,
        uploadedAt: new Date().toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }),
      };
      setUploadHistory((prev) => {
        const nextHistory = [entry, ...prev].slice(0, 50);
        persistValue('uploadHistory', nextHistory);
        return nextHistory;
      });
    }
  };

  const restoreArchiveEdition = (publishDate, editionId) => {
    const archiveKey = makeArchiveKey(publishDate, editionId);
    const record = archiveEditions[archiveKey];
    if (!record?.pages?.length) return false;

    setSelectedDate(publishDate);
    setUploadedEditions((prev) => {
      const updated = { ...prev, [editionId]: record.pages };
      persistValue('uploadedEditions', updated);
      return updated;
    });
    return true;
  };

  const clearUploadHistory = () => {
    setUploadHistory([]);
    persistValue('uploadHistory', []);
  };

  const updatePageHotspots = (editionId, pageIndex, hotspots) => {
    setUploadedEditions((prev) => {
      const currentPages = prev[editionId];
      if (!currentPages?.length) return prev;
      const updatedPages = currentPages.map((p, idx) =>
        idx === pageIndex ? { ...p, hotspots } : p
      );
      const updated = { ...prev, [editionId]: updatedPages };
      persistValue('uploadedEditions', updated);

      const archiveKey = makeArchiveKey(selectedDate, editionId);
      setArchiveEditions((archPrev) => {
        if (!archPrev[archiveKey]) return archPrev;
        const nextArch = {
          ...archPrev,
          [archiveKey]: { ...archPrev[archiveKey], pages: updatedPages },
        };
        persistValue('archiveEditions', nextArch);
        return nextArch;
      });

      return updated;
    });
  };

  const updateCustomLogo = (logoDataUrl) => {
    const nextLogo = logoDataUrl || DEFAULT_LOGO_PATH;
    setCustomLogo(nextLogo);
    persistValue('customLogo', nextLogo);
  };

  const updateBreakingNews = (newsList) => {
    setBreakingNews(newsList);
    persistValue('breakingNews', newsList);
  };

  const updateTickerNews = (nextList) => {
    const safeList = Array.isArray(nextList) ? nextList : [];
    setTickerNews(safeList);
    persistValue('tickerNews', safeList);
    try {
      localStorage.setItem('dpj_ticker_news', JSON.stringify(safeList));
    } catch {}
  };

  const updateAdsList = (updatedAds) => {
    setAdsList(updatedAds);
    persistValue('adsList', updatedAds);
  };

  const getArchiveEditionsByDate = useCallback(
    (dateStr) => {
      const targetDate = dateStr || selectedDate;
      return Object.values(archiveEditions).filter(
        (item) => item.publishDate === targetDate && item.pages?.length > 0
      );
    },
    [archiveEditions, selectedDate]
  );

  const getAvailableArchiveDates = useCallback(() => {
    const dates = new Set(
      Object.values(archiveEditions)
        .filter((item) => item.pages?.length > 0)
        .map((item) => item.publishDate)
    );
    return Array.from(dates).sort((a, b) => b.localeCompare(a));
  }, [archiveEditions]);

  const getEditionPages = (editionId, dateStr = null) => {
    if (dateStr) {
      const archived = archiveEditions[makeArchiveKey(dateStr, editionId)];
      if (archived?.pages?.length > 0) {
        return archived.pages;
      }
    }
    if (uploadedEditions[editionId]?.length > 0) {
      return uploadedEditions[editionId];
    }
    const ed = ALL_EDITIONS.find((e) => e.id === editionId) || ALL_EDITIONS[0];
    const labelDate = dateStr || selectedDate;
    return [
      { title: 'पान १ - मुख्य पान', dataUrl: generateSamplePage(ed.name, 1, 'मुख्य पान', labelDate), hotspots: [] },
      { title: 'पान २ - राष्ट्रीय व राज्य', dataUrl: generateSamplePage(ed.name, 2, 'राष्ट्रीय व राज्य', labelDate), hotspots: [] },
      { title: 'पान ३ - राजकारण व अर्थकारण', dataUrl: generateSamplePage(ed.name, 3, 'राजकारण', labelDate), hotspots: [] },
      { title: 'पान ४ - क्रीडा व मनोरंजन', dataUrl: generateSamplePage(ed.name, 4, 'क्रीडा', labelDate), hotspots: [] },
    ];
  };

  const isTodayEdition = selectedDate === TODAY_ISO;

  return (
    <EpaperContext.Provider
      value={{
        selectedDate,
        setSelectedDate,
        isTodayEdition,
        uploadedEditions,
        archiveEditions,
        uploadHistory,
        clearUploadHistory,
        saveEditionPages,
        restoreArchiveEdition,
        getArchiveEditionsByDate,
        getAvailableArchiveDates,
        updatePageHotspots,
        customLogo,
        updateCustomLogo,
        breakingNews,
        updateBreakingNews,
        tickerNews,
        updateTickerNews,
        adsList,
        updateAdsList,
        getEditionPages,
      }}
    >
      {children}
    </EpaperContext.Provider>
  );
}

export const useEpaper = () => useContext(EpaperContext);