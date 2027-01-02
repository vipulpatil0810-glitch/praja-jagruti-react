import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import * as pdfjsLib from 'pdfjs-dist';
import {
  Upload,
  Trash2,
  CheckCircle,
  Lock,
  LogOut,
  Flame,
  Megaphone,
  Newspaper,
  Home,
  Clock,
  FileText,
  SquareMousePointer,
  X,
  PlusCircle,
  Plus,
  Image as ImageIcon,
} from 'lucide-react';
import { ALL_EDITIONS } from '../data/editionsData';
import { LATEST_NEWS_DATA } from '../data/latestNewsData';
import { useEpaper } from '../context/EpaperContext';
import { epaperApi } from '../services/epaperApi';
import { latestNewsApi } from '../services/latestNewsApi';
import {
  getAdminToken,
  setAdminToken,
  verifyAdminPassword,
  verifyAdminOtp,
} from '../services/adminAuth';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

const HD_PDF_SCALE = 3.2;
const HD_JPEG_QUALITY = 0.95;
const MIN_OTP_SECONDS_LEFT = 2;

const TABS = [
  { id: 'epaper', label: 'ई-पेपर अपलोड', icon: Upload },
  { id: 'latest', label: 'ताज्या बातम्या', icon: PlusCircle },
  { id: 'ticker', label: 'न्यूज टिकर', icon: Newspaper },
  { id: 'breaking', label: 'ब्रेकिंग न्यूज', icon: Flame },
  { id: 'settings', label: 'सेटिंग्ज / लोगो', icon: ImageIcon },
];

export default function AdminUploadPage() {
  const {
    uploadedEditions,
    archiveEditions,
    uploadHistory,
    clearUploadHistory,
    saveEditionPages,
    updatePageHotspots,
    customLogo,
    updateCustomLogo,
    breakingNews,
    updateBreakingNews,
    tickerNews = [],
    updateTickerNews,
    adsList,
    selectedDate,
    setSelectedDate,
    syncStatus,
    syncError,
  } = useEpaper();

  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(getAdminToken()));
  const [loginStep, setLoginStep] = useState('password'); // 'password' | 'otp'
  const [challengeToken, setChallengeToken] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [totpInput, setTotpInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [otpSecLeft, setOtpSecLeft] = useState(() => 30 - (Math.floor(Date.now() / 1000) % 30));
  const [activeTab, setActiveTab] = useState('epaper');
  const [targetEdition, setTargetEdition] = useState('national');
  const [newHeadline, setNewHeadline] = useState('');
  const [isProcessingPdf, setIsProcessingPdf] = useState(false);
  const [pdfStatusText, setPdfStatusText] = useState('');

  // Bottom News Ticker (खालची बातमी पट्टी) Manual Entry State
  const [tickerTag, setTickerTag] = useState('पुणे');
  const [tickerTitle, setTickerTitle] = useState('');
  const [tickerDetails, setTickerDetails] = useState('');
  const [tickerEditionId, setTickerEditionId] = useState('pune');
  const [tickerImageUrl, setTickerImageUrl] = useState('');

  // Latest News (ताज्या बातम्या) Live Post State
  const [liveNewsList, setLiveNewsList] = useState(() => {
    try {
      const saved = localStorage.getItem('dpj_latest_news');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isSubmittingNews, setIsSubmittingNews] = useState(false);
  const [hiddenDefaultIds, setHiddenDefaultIds] = useState(() => {
    try {
      const saved = localStorage.getItem('dpj_hidden_news_ids');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [newsCategory, setNewsCategory] = useState('राष्ट्रीय');
  const [newsTitle, setNewsTitle] = useState('');
  const [newsSummary, setNewsSummary] = useState('');
  const [newsContent, setNewsContent] = useState('');
  const [newsImage, setNewsImage] = useState('');
  const [isProcessingNewsPdf, setIsProcessingNewsPdf] = useState(false);

  // Hotspot Mapping Modal State
  const [mappingPageIdx, setMappingPageIdx] = useState(null);
  const [draftBox, setDraftBox] = useState(null);
  const [dragStart, setDragStart] = useState(null);
  const [activeSpotAction, setActiveSpotAction] = useState(null);
  const mapStageRef = useRef(null);

  const navigate = useNavigate();

  const handleLogout = () => {
    setAdminToken(null);
    sessionStorage.removeItem('dpj_admin_auth');
    setIsAuthenticated(false);
    setLoginStep('password');
    setChallengeToken('');
    setPasswordInput('');
    setTotpInput('');
    setLoginError('');
  };

  useEffect(() => {
    if (isAuthenticated || loginStep !== 'otp') return;
    const updateTimer = () => {
      setOtpSecLeft(30 - (Math.floor(Date.now() / 1000) % 30));
    };
    updateTimer();
    const id = setInterval(updateTimer, 500);
    return () => clearInterval(id);
  }, [isAuthenticated, loginStep]);

  useEffect(() => {
    if (syncError && syncError.toLowerCase().includes('session expired')) {
      handleLogout();
    }
  }, [syncError]);

  useEffect(() => {
    let active = true;
    latestNewsApi
      .list()
      .then((rows) => {
        if (!active || !Array.isArray(rows)) return;
        setLiveNewsList(rows);
        try {
          localStorage.setItem('dpj_latest_news', JSON.stringify(rows));
        } catch {
          // ignore storage quota errors
        }
      })
      .catch((err) => {
        console.error('Failed to fetch latest news from backend:', err);
      });
    return () => {
      active = false;
    };
  }, []);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!passwordInput.trim()) {
      setLoginError('कृपया Admin पासवर्ड टाका.');
      return;
    }

    setIsLoggingIn(true);
    setLoginError('');
    try {
      const data = await verifyAdminPassword(passwordInput);
      if (data?.requiresOtp && data?.challengeToken) {
        setChallengeToken(data.challengeToken);
        setPasswordInput('');
        setTotpInput('');
        setLoginStep('otp');
      } else {
        setIsAuthenticated(true);
        setPasswordInput('');
        setTotpInput('');
      }
    } catch (err) {
      setLoginError(err?.message || 'चुकीचा पासवर्ड! कृपया पुन्हा प्रयत्न करा.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();

    const remainingSec = 30 - (Math.floor(Date.now() / 1000) % 30);
    if (remainingSec <= MIN_OTP_SECONDS_LEFT) {
      return; // Silent ignore: no API call, no error message
    }

    const cleanTotp = totpInput.replace(/\D/g, '').trim();
    if (cleanTotp.length !== 6) {
      setLoginError('Authenticator app मधील ६-अंकी OTP टाका.');
      return;
    }

    if (!challengeToken) {
      setLoginStep('password');
      setLoginError('सेशन संपले. कृपया पासवर्ड पुन्हा टाका.');
      return;
    }

    setIsLoggingIn(true);
    setLoginError('');
    try {
      const res = await verifyAdminOtp(challengeToken, cleanTotp);
      if (!res) return;
      setIsAuthenticated(true);
      setChallengeToken('');
      setTotpInput('');
      setLoginStep('password');
    } catch (err) {
      setAdminToken(null);
      const msg = err?.message || 'चुकीचा किंवा कालबाह्य OTP! कृपया पुन्हा प्रयत्न करा.';
      setLoginError(msg);
      setTotpInput('');
      if (
        msg.toLowerCase().includes('session expired') ||
        msg.toLowerCase().includes('invalid login session')
      ) {
        setChallengeToken('');
        setLoginStep('password');
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  if (!isAuthenticated) {
    const isOtpLocked = loginStep === 'otp' && otpSecLeft <= MIN_OTP_SECONDS_LEFT;

    return (
      <main className="min-h-screen bg-slate-100 flex items-center justify-center px-4 py-12">
        <form
          onSubmit={loginStep === 'password' ? handlePasswordSubmit : handleOtpSubmit}
          className="bg-white border border-slate-200 rounded-2xl shadow-lg max-w-sm w-full p-6 space-y-4"
        >
          <div className="text-center">
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-700 flex items-center justify-center mx-auto mb-3">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">दैनिक प्रजा जागृती</h2>
            <p className="text-xs text-slate-500 mt-1">
              {loginStep === 'password'
                ? 'पायरी १/२: Admin पासवर्ड टाका'
                : 'पायरी २/२: Authenticator OTP (6 digits)'}
            </p>
          </div>

          <div className="space-y-3">
            {loginStep === 'password' ? (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Admin पासवर्ड</label>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="पासवर्ड टाका..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-red-700"
                  autoFocus
                  required
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Authenticator OTP (6 digits)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={totpInput}
                  onChange={(e) => setTotpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm font-mono font-bold tracking-[0.35em] text-center focus:outline-none focus:border-red-700"
                  autoFocus
                  required
                />
              </div>
            )}

            {loginError && (
              <p className="text-xs text-red-600 font-semibold mt-1">{loginError}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoggingIn || isOtpLocked}
            className="w-full bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white font-bold py-2.5 rounded-lg text-xs transition"
          >
            {isLoggingIn
              ? 'तपासत आहे...'
              : loginStep === 'password'
              ? 'पुढे जा (Next)'
              : 'स्टुडिओ उघडा (Login)'}
          </button>

          {loginStep === 'otp' && (
            <button
              type="button"
              onClick={() => {
                setLoginStep('password');
                setChallengeToken('');
                setTotpInput('');
                setLoginError('');
              }}
              className="w-full text-xs text-slate-500 hover:text-slate-700 font-semibold"
            >
              ← पासवर्ड पुन्हा टाका
            </button>
          )}
        </form>
      </main>
    );
  }

  const currentUploadedPages = uploadedEditions[targetEdition] || [];
  const activeMapPage =
    mappingPageIdx !== null ? currentUploadedPages[mappingPageIdx] : null;
  const visibleDefaultNews = LATEST_NEWS_DATA.filter(
    (item) => !hiddenDefaultIds.includes(item.id)
  );

  const handleFilesChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const firstFile = files[0];
    const publishDate = selectedDate || '2026-12-18';
    const archiveKey = `${publishDate}::${targetEdition}`;

    if (archiveEditions?.[archiveKey]?.pages?.length > 0) {
      const ok = window.confirm(
        `${publishDate} (${targetEdition}) साठी आधीच अंक उपलब्ध आहे. तो बदलून नवीन अपलोड करायचा आहे का?`
      );
      if (!ok) {
        e.target.value = '';
        return;
      }
    }

    if (firstFile.type === 'application/pdf' || firstFile.name.toLowerCase().endsWith('.pdf')) {
      setIsProcessingPdf(true);
      setPdfStatusText('HD PDF वाचली जात आहे...');
      try {
        const arrayBuffer = await firstFile.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const baseTitle = firstFile.name.replace(/\.pdf$/i, '');
        const rawPages = [];

        for (let i = 1; i <= pdf.numPages; i++) {
          setPdfStatusText(`Ultra-HD पान ${i}/${pdf.numPages} तयार होत आहे...`);
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale: HD_PDF_SCALE });
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(viewport.width));
          canvas.height = Math.max(1, Math.round(viewport.height));

          const ctx = canvas.getContext('2d', { alpha: false });
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport }).promise;

          rawPages.push({
            title: `पान ${i} - ${baseTitle}`,
            dataUrl: canvas.toDataURL('image/jpeg', HD_JPEG_QUALITY),
            hotspots: [],
          });

          canvas.width = 0;
          canvas.height = 0;
        }

        setPdfStatusText('HD पाने सर्व्हरवर सेव्ह होत आहेत...');
        const storedPages = await epaperApi.uploadPages(archiveKey, rawPages);

        const syncRes = await saveEditionPages(targetEdition, storedPages, {
          fileName: firstFile.name,
          fileType: 'PDF',
          publishDate,
        });
        if (syncRes?.status === 401) {
          handleLogout();
          return;
        }

        setPdfStatusText(`HD पाने सेव्ह झाली (${storedPages.length} पाने).`);
      } catch (err) {
        if (err?.status === 401) {
          handleLogout();
          return;
        }
        console.error('PDF upload failed:', err);
        setPdfStatusText('');
        alert(`PDF अपलोड करताना त्रुटी आली: ${err?.message || 'कृपया पुन्हा प्रयत्न करा.'}`);
      } finally {
        setIsProcessingPdf(false);
        e.target.value = '';
      }
      return;
    }

    setIsProcessingPdf(true);
    setPdfStatusText('इमेजेस सर्व्हरवर सेव्ह होत आहेत...');
    try {
      const rawPages = await Promise.all(
        files.map(
          (file, idx) =>
            new Promise((resolve) => {
              const reader = new FileReader();
              reader.onload = (ev) =>
                resolve({
                  title: `पान ${idx + 1} - ${file.name.replace(/\.[^/.]+$/, '')}`,
                  dataUrl: ev.target.result,
                  hotspots: [],
                });
              reader.readAsDataURL(file);
            })
        )
      );

      const storedPages = await epaperApi.uploadPages(archiveKey, rawPages);

      const syncRes = await saveEditionPages(targetEdition, storedPages, {
        fileName: files.length === 1 ? firstFile.name : `${files.length} Images (${firstFile.name}...)`,
        fileType: 'Image',
        publishDate,
      });
      if (syncRes?.status === 401) {
        handleLogout();
        return;
      }

      setPdfStatusText(`इमेजेस सेव्ह झाल्या (${storedPages.length} पाने).`);
    } catch (err) {
      if (err?.status === 401) {
        handleLogout();
        return;
      }
      console.error('Image upload failed:', err);
      setPdfStatusText('');
      alert(`इमेज अपलोड करताना त्रुटी आली: ${err?.message || 'कृपया पुन्हा प्रयत्न करा.'}`);
    } finally {
      setIsProcessingPdf(false);
      e.target.value = '';
    }
  };

  const handleNewsFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      setIsProcessingNewsPdf(true);
      try {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const page = await pdf.getPage(1);
        const viewport = page.getViewport({ scale: 2.5 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d', { alpha: false });
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;

        setNewsImage(canvas.toDataURL('image/jpeg', 0.92));
        alert(`PDF "${file.name}" चे पहिले पान प्रीव्ह्यू म्हणून जोडले गेले आहे!`);
      } catch {
        alert('PDF वाचताना त्रुटी आली. कृपया दुसरी PDF किंवा फोटो निवडा.');
      } finally {
        setIsProcessingNewsPdf(false);
        e.target.value = '';
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => setNewsImage(ev.target.result);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddLatestNews = async (e) => {
    e.preventDefault();
    if (!newsTitle.trim() || !newsSummary.trim() || isSubmittingNews) return;

    const now = new Date();
    const formattedDate = now.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    const newPost = {
      id: `live-${Date.now()}`,
      category: newsCategory,
      title: newsTitle.trim(),
      summary: newsSummary.trim(),
      date: formattedDate,
      image:
        newsImage.trim() ||
        'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&auto=format&fit=crop',
      content: newsContent.trim()
        ? newsContent.trim().split('\n').filter(Boolean)
        : [newsSummary.trim()],
    };

    setIsSubmittingNews(true);
    try {
      const saved = await latestNewsApi.create(newPost);
      const updated = [saved || newPost, ...liveNewsList];
      setLiveNewsList(updated);
      try {
        localStorage.setItem('dpj_latest_news', JSON.stringify(updated));
      } catch {
        // ignore storage quota errors
      }
      setNewsTitle('');
      setNewsSummary('');
      setNewsContent('');
      setNewsImage('');
    } catch (err) {
      if (err?.status === 401) {
        handleLogout();
        return;
      }
      alert(`बातमी सेव्ह करताना त्रुटी आली: ${err?.message || 'कृपया पुन्हा प्रयत्न करा.'}`);
    } finally {
      setIsSubmittingNews(false);
    }
  };

  const handleDeleteLiveNews = async (id) => {
    try {
      await latestNewsApi.remove(id);
      const updated = liveNewsList.filter((item) => item.id !== id);
      setLiveNewsList(updated);
      try {
        localStorage.setItem('dpj_latest_news', JSON.stringify(updated));
      } catch {
        // ignore storage quota errors
      }
    } catch (err) {
      if (err?.status === 401) {
        handleLogout();
        return;
      }
      alert(`बातमी डिलीट करताना त्रुटी आली: ${err?.message || 'कृपया पुन्हा प्रयत्न करा.'}`);
    }
  };

  const handleHideDefaultNews = (id) => {
    const updated = [...hiddenDefaultIds, id];
    setHiddenDefaultIds(updated);
    localStorage.setItem('dpj_hidden_news_ids', JSON.stringify(updated));
  };

  const handleTickerImageFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setTickerImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddTickerNews = (e) => {
    e.preventDefault();
    const cleanTitle = tickerTitle.trim();
    if (!cleanTitle) return;

    if (typeof updateTickerNews !== 'function') {
      alert('EpaperContext mein updateTickerNews missing hai.');
      return;
    }

    const newItem = {
      id: `ticker-${Date.now()}`,
      tag: tickerTag.trim() || 'ताज्या बातम्या',
      title: cleanTitle,
      details: tickerDetails.trim(),
      editionId: tickerEditionId || 'national',
      imageUrl: tickerImageUrl || '',
    };

    updateTickerNews([newItem, ...tickerNews]);
    setTickerTitle('');
    setTickerDetails('');
    setTickerImageUrl('');
  };

  const handleDeleteTickerNews = (id) => {
    if (typeof updateTickerNews !== 'function') {
      alert('EpaperContext mein updateTickerNews missing hai.');
      return;
    }
    updateTickerNews(tickerNews.filter((item) => item.id !== id));
  };

  const getPercentCoords = (e) => {
    const rect = mapStageRef.current.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)),
      y: Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)),
    };
  };

  const handleMapMouseDown = (e) => {
    if (!mapStageRef.current || activeSpotAction) return;
    const { x, y } = getPercentCoords(e);
    setDragStart({ xPct: x, yPct: y });
    setDraftBox({ left: x, top: y, width: 0, height: 0 });
  };

  const handleSpotMouseDown = (e, spot, type) => {
    e.stopPropagation();
    if (!mapStageRef.current) return;
    const { x, y } = getPercentCoords(e);
    setActiveSpotAction({
      id: spot.id,
      type,
      startX: x,
      startY: y,
      orig: { left: spot.left, top: spot.top, width: spot.width, height: spot.height },
    });
  };

  const handleMapMouseMove = (e) => {
    if (!mapStageRef.current) return;
    const { x, y } = getPercentCoords(e);

    if (activeSpotAction && mappingPageIdx !== null && activeMapPage) {
      const dx = x - activeSpotAction.startX;
      const dy = y - activeSpotAction.startY;
      const { orig, type, id } = activeSpotAction;

      const updatedSpots = (activeMapPage.hotspots || []).map((s) => {
        if (s.id !== id) return s;
        if (type === 'move') {
          const newLeft = Math.max(0, Math.min(100 - orig.width, orig.left + dx));
          const newTop = Math.max(0, Math.min(100 - orig.height, orig.top + dy));
          return { ...s, left: newLeft, top: newTop };
        }
        const newWidth = Math.max(1.5, Math.min(100 - orig.left, orig.width + dx));
        const newHeight = Math.max(1.5, Math.min(100 - orig.top, orig.height + dy));
        return { ...s, width: newWidth, height: newHeight };
      });
      updatePageHotspots(targetEdition, mappingPageIdx, updatedSpots);
      return;
    }

    if (!dragStart) return;
    setDraftBox({
      left: Math.min(dragStart.xPct, x),
      top: Math.min(dragStart.yPct, y),
      width: Math.abs(x - dragStart.xPct),
      height: Math.abs(y - dragStart.yPct),
    });
  };

  const handleMapMouseUp = () => {
    if (activeSpotAction) {
      setActiveSpotAction(null);
      return;
    }
    if (!dragStart || !draftBox || mappingPageIdx === null) return;
    setDragStart(null);
    if (draftBox.width > 1 && draftBox.height > 1) {
      const existing = activeMapPage?.hotspots || [];
      const nextSpots = [
        ...existing,
        {
          id: Date.now(),
          title: `बातमी ${existing.length + 1}`,
          ...draftBox,
        },
      ];
      updatePageHotspots(targetEdition, mappingPageIdx, nextSpots);
    }
    setDraftBox(null);
  };

  const handleDeleteHotspot = (spotId) => {
    if (mappingPageIdx === null || !activeMapPage) return;
    const nextSpots = (activeMapPage.hotspots || []).filter((s) => s.id !== spotId);
    updatePageHotspots(targetEdition, mappingPageIdx, nextSpots);
  };

  const handleClearAllHotspots = () => {
    if (mappingPageIdx === null) return;
    updatePageHotspots(targetEdition, mappingPageIdx, []);
  };

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => updateCustomLogo(ev.target.result);
    reader.readAsDataURL(file);
  };

  const handleAddBreakingNews = () => {
    if (!newHeadline.trim()) return;
    updateBreakingNews([newHeadline.trim(), ...breakingNews]);
    setNewHeadline('');
  };

  return (
    <main className="min-h-screen bg-slate-100 py-5 px-4 text-xs">
      <div className="max-w-6xl mx-auto space-y-4">
        {/* Top Bar */}
        <div className="bg-slate-900 text-white rounded-2xl px-5 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-extrabold tracking-wide">
              दैनिक प्रजा जागृती — Admin Studio
            </h1>
            <p className="text-[11px] text-slate-400">
              JWT + 2FA (TOTP) Protected • Tab-based workspace • TiDB Cloud data safe on history clear
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => navigate(`/reader/${targetEdition}`)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-2 rounded-lg flex items-center gap-1.5"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              लाईव्ह पहा
            </button>
            <button
              onClick={() => navigate('/')}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold px-3 py-2 rounded-lg flex items-center gap-1.5"
            >
              <Home className="w-3.5 h-3.5" />
              वेबसाइट
            </button>
            <button
              onClick={handleLogout}
              className="bg-red-700 hover:bg-red-600 text-white font-bold px-3 py-2 rounded-lg flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              लॉगआउट
            </button>
          </div>
        </div>

        {/* Workspace Tabs + Ads Manager */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-2 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex flex-wrap gap-1.5">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 rounded-lg font-bold flex items-center gap-1.5 transition ${
                    isActive
                      ? 'bg-red-700 text-white shadow-sm'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => navigate('/admin/ads')}
            className="px-3.5 py-2 rounded-lg font-bold flex items-center gap-1.5 text-slate-700 hover:bg-slate-100 border border-slate-200 transition"
          >
            <Megaphone className="w-3.5 h-3.5 text-red-700" />
            Ads Manager
            {adsList?.length > 0 && (
              <span className="bg-red-700 text-white px-1.5 py-0.5 rounded-full text-[10px]">
                {adsList.length}
              </span>
            )}
          </button>
        </div>

        {/* TAB 1: E-PAPER UPLOAD */}
        {activeTab === 'epaper' && (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">आवृत्ती / जिल्हा</label>
                  <select
                    value={targetEdition}
                    onChange={(e) => setTargetEdition(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold text-slate-900"
                  >
                    {ALL_EDITIONS.map((ed) => (
                      <option key={ed.id} value={ed.id}>
                        {ed.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">प्रकाशन तारीख</label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold text-slate-900"
                  />
                </div>
              </div>

              <label className="block border-2 border-dashed border-red-300 bg-red-50/40 hover:bg-red-50 rounded-xl p-5 text-center cursor-pointer transition">
                <Upload className="w-7 h-7 text-red-700 mx-auto mb-1.5" />
                <p className="font-bold text-slate-800 text-sm">
                  {isProcessingPdf
                    ? pdfStatusText || 'HD PDF पाने तयार होत आहेत...'
                    : 'संपूर्ण PDF फाइल किंवा इमेजेस अपलोड करण्यासाठी क्लिक करा'}
                </p>
                <p className="text-slate-500 mt-0.5">PDF (Ultra-HD) किंवा JPG / PNG / WebP</p>
                <input
                  type="file"
                  accept="application/pdf,image/*"
                  multiple
                  onChange={handleFilesChange}
                  disabled={isProcessingPdf}
                  className="hidden"
                />
              </label>

              {(pdfStatusText || syncStatus || syncError) && (
                <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold">
                  {pdfStatusText && <span className="text-slate-700">{pdfStatusText}</span>}
                  {syncStatus && <span className="text-emerald-700">{syncStatus}</span>}
                  {syncError && <span className="text-red-600">{syncError}</span>}
                </div>
              )}
            </div>

            {/* Compact 3-Column Pages Grid */}
            {currentUploadedPages.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-slate-900 text-sm">
                    अपलोड केलेली पाने ({currentUploadedPages.length})
                  </h3>
                  <span className="text-slate-500 font-semibold">Grid View</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {currentUploadedPages.map((p, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col gap-2.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <img
                          src={p.dataUrl}
                          alt={p.title}
                          className="w-12 h-16 object-cover rounded border shrink-0 bg-white"
                        />
                        <input
                          type="text"
                          value={p.title}
                          onChange={(e) => {
                            const copy = [...currentUploadedPages];
                            copy[idx] = { ...copy[idx], title: e.target.value };
                            saveEditionPages(targetEdition, copy, { publishDate: selectedDate });
                          }}
                          className="font-bold text-slate-800 bg-white border border-slate-200 rounded px-2 py-1.5 w-full text-xs"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setMappingPageIdx(idx)}
                          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold px-2.5 py-1.5 rounded-lg flex items-center justify-center gap-1"
                        >
                          <SquareMousePointer className="w-3.5 h-3.5" />
                          मार्क ({p.hotspots?.length || 0})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const copy = currentUploadedPages.filter((_, i) => i !== idx);
                            saveEditionPages(targetEdition, copy, { publishDate: selectedDate });
                          }}
                          className="text-red-600 hover:bg-red-50 border border-red-200 p-1.5 rounded-lg"
                          title="Delete page"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Compact Scrollable Upload History */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-slate-900 flex items-center gap-1.5 text-sm">
                    <Clock className="w-4 h-4 text-red-700" />
                    अपलोड हिस्ट्री
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    हिस्ट्री साफ केल्याने TiDB Cloud मधील पेपर डिलीट होत नाही.
                  </p>
                </div>
                {uploadHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('सर्व अपलोड हिस्ट्री साफ करायची आहे? (TiDB डेटा सुरक्षित राहील)')) {
                        clearUploadHistory();
                      }
                    }}
                    className="text-red-600 hover:bg-red-50 border border-red-200 font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    हिस्ट्री साफ करा
                  </button>
                )}
              </div>

              {uploadHistory.length === 0 ? (
                <p className="text-slate-500 bg-slate-50 border border-dashed border-slate-200 rounded-lg p-4 text-center">
                  अजून कोणताही अपलोड रेकॉर्ड नाही.
                </p>
              ) : (
                <div className="overflow-auto max-h-56 border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 text-slate-600 sticky top-0">
                      <tr>
                        <th className="py-2 px-3">फाइल</th>
                        <th className="py-2 px-3">प्रकार</th>
                        <th className="py-2 px-3">आवृत्ती</th>
                        <th className="py-2 px-3">पाने</th>
                        <th className="py-2 px-3">वेळ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {uploadHistory.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50">
                          <td className="py-2 px-3 font-bold text-slate-800 flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-red-600 shrink-0" />
                            <span className="truncate max-w-[220px]">{item.fileName}</span>
                          </td>
                          <td className="py-2 px-3">
                            <span className="px-2 py-0.5 rounded bg-red-50 text-red-700 font-bold">
                              {item.fileType}
                            </span>
                          </td>
                          <td className="py-2 px-3 font-semibold">{item.editionName}</td>
                          <td className="py-2 px-3">{item.pageCount}</td>
                          <td className="py-2 px-3 text-slate-600 whitespace-nowrap">{item.uploadedAt}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: LATEST NEWS (2-Column Split) */}
        {activeTab === 'latest' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <form
              onSubmit={handleAddLatestNews}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl shadow-sm p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-slate-900 text-sm">ताज्या बातम्या पोस्ट करा</h3>
                <button
                  type="button"
                  onClick={() => navigate('/latest-news')}
                  className="text-red-700 hover:underline font-bold"
                >
                  पेज पहा →
                </button>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">विभाग / शहर</label>
                <select
                  value={newsCategory}
                  onChange={(e) => setNewsCategory(e.target.value)}
                  className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 font-bold text-slate-800"
                >
                  <option value="राष्ट्रीय">राष्ट्रीय</option>
                  <option value="राजकारण">राजकारण</option>
                  <option value="महाराष्ट्र">महाराष्ट्र</option>
                  <option value="पुणे शहर">पुणे शहर</option>
                  <option value="मुंबई शहर">मुंबई शहर</option>
                  <option value="नागपूर">नागपूर</option>
                  <option value="नाशिक">नाशिक</option>
                  <option value="कोल्हापूर">कोल्हापूर</option>
                  <option value="सांगली">सांगली</option>
                  <option value="सातारा">सातारा</option>
                  <option value="अकोला">अकोला</option>
                  <option value="सोलापूर">सोलापूर</option>
                  <option value="अहिल्यानगर">अहिल्यानगर</option>
                  <option value="जळगाव">जळगाव</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">हेडलाइन *</label>
                <input
                  type="text"
                  value={newsTitle}
                  onChange={(e) => setNewsTitle(e.target.value)}
                  placeholder="उदा. पुणे मेट्रोचा नवा टप्पा..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">सारांश *</label>
                <input
                  type="text"
                  value={newsSummary}
                  onChange={(e) => setNewsSummary(e.target.value)}
                  placeholder="१-२ ओळींत माहिती..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">सविस्तर बातमी</label>
                <textarea
                  rows={3}
                  value={newsContent}
                  onChange={(e) => setNewsContent(e.target.value)}
                  placeholder="प्रत्येक परिच्छेद नवीन ओळीवर..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>

              <input
                type="text"
                value={newsImage}
                onChange={(e) => setNewsImage(e.target.value)}
                placeholder="फोटो URL..."
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              />

              <div className="flex items-center gap-2">
                <label className="flex-1 bg-slate-100 border border-slate-300 hover:bg-slate-200 font-bold text-slate-700 px-3 py-2 rounded-lg text-center cursor-pointer">
                  {isProcessingNewsPdf ? 'PDF वाचत आहे...' : 'फोटो / PDF'}
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={handleNewsFileUpload}
                    disabled={isProcessingNewsPdf}
                    className="hidden"
                  />
                </label>
                <button
                  type="submit"
                  disabled={isSubmittingNews}
                  className="flex-1 bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white font-bold px-4 py-2 rounded-lg"
                >
                  {isSubmittingNews ? 'सेव्ह होत आहे...' : 'पोस्ट करा'}
                </button>
              </div>
            </form>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl shadow-sm p-5 space-y-2.5 max-h-[70vh] overflow-y-auto">
              <h4 className="font-extrabold text-slate-800 text-sm">
                सर्व ताज्या बातम्या ({liveNewsList.length + visibleDefaultNews.length})
              </h4>

              {liveNewsList.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-lg p-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img src={item.image} alt="" className="w-12 h-9 object-cover rounded border shrink-0" />
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 truncate">
                        <span className="text-red-700 mr-1">[{item.category}]</span>
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-400">{item.date} • Live (TiDB)</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteLiveNews(item.id)}
                    className="text-red-600 hover:bg-red-50 p-1.5 rounded shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              {visibleDefaultNews.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg p-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img src={item.image} alt="" className="w-12 h-9 object-cover rounded border shrink-0" />
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 truncate">
                        <span className="text-red-700 mr-1">[{item.category}]</span>
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-400">{item.date} • Default</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleHideDefaultNews(item.id)}
                    className="text-red-600 hover:bg-red-50 p-1.5 rounded shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: TICKER NEWS (2-Column Split) */}
        {activeTab === 'ticker' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <form
              onSubmit={handleAddTickerNews}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl shadow-sm p-5 space-y-3"
            >
              <h3 className="font-extrabold text-slate-900 text-sm">
                खालची बातमी पट्टी (Bottom Ticker)
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={tickerTag}
                  onChange={(e) => setTickerTag(e.target.value)}
                  placeholder="टॅग (उदा. पुणे)"
                  className="border border-slate-300 rounded-lg px-3 py-2 font-semibold"
                />
                <select
                  value={tickerEditionId}
                  onChange={(e) => setTickerEditionId(e.target.value)}
                  className="border border-slate-300 rounded-lg px-2.5 py-2 font-semibold"
                >
                  {ALL_EDITIONS.map((ed) => (
                    <option key={ed.id} value={ed.id}>
                      {ed.name}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={tickerTitle}
                onChange={(e) => setTickerTitle(e.target.value)}
                placeholder="बातमीची मथळा..."
                className="w-full border border-slate-300 rounded-lg px-3 py-2 font-semibold"
                required
              />
              <input
                type="text"
                value={tickerDetails}
                onChange={(e) => setTickerDetails(e.target.value)}
                placeholder="तपशील (ऐच्छिक)..."
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              />
              <div className="flex items-center gap-2">
                <label className="flex-1 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg px-3 py-2 font-bold text-slate-700 text-center cursor-pointer truncate">
                  {tickerImageUrl ? 'फोटो निवडला ✓' : 'फोटो (Optional)'}
                  <input type="file" accept="image/*" onChange={handleTickerImageFile} className="hidden" />
                </label>
                <button
                  type="submit"
                  className="bg-red-700 hover:bg-red-800 text-white font-bold rounded-lg px-4 py-2 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>
            </form>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl shadow-sm p-5 space-y-2 max-h-[65vh] overflow-y-auto">
              <h4 className="font-extrabold text-slate-800 text-sm">
                सेव्ह केलेल्या टिकर बातम्या ({tickerNews.length})
              </h4>
              {tickerNews.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-10 h-10 object-cover object-top rounded border shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <span className="text-red-700 font-bold mr-1.5">[{item.tag}]</span>
                      <span className="font-semibold text-slate-800">{item.title}</span>
                      {item.details && (
                        <p className="text-[11px] text-slate-500 truncate">{item.details}</p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteTickerNews(item.id)}
                    className="text-red-600 hover:bg-red-50 p-1 rounded shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: BREAKING NEWS */}
        {activeTab === 'breaking' && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 space-y-3">
            <h3 className="font-extrabold text-red-700 flex items-center gap-1.5 text-sm">
              <Flame className="w-4 h-4" />
              ब्रेकिंग न्यूज टिकर
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newHeadline}
                onChange={(e) => setNewHeadline(e.target.value)}
                placeholder="नवीन ब्रेकिंग हेडलाइन..."
                className="flex-1 border border-slate-300 rounded-lg px-3 py-2"
              />
              <button
                type="button"
                onClick={handleAddBreakingNews}
                className="bg-red-700 hover:bg-red-800 text-white font-bold px-4 py-2 rounded-lg shrink-0"
              >
                जोडा (Add)
              </button>
            </div>
            <div className="space-y-1.5 max-h-[60vh] overflow-y-auto">
              {breakingNews.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                >
                  <span className="font-semibold text-slate-800">{item}</span>
                  <button
                    type="button"
                    onClick={() => updateBreakingNews(breakingNews.filter((_, i) => i !== idx))}
                    className="text-red-600 hover:bg-red-50 p-1 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: SETTINGS / LOGO */}
        {activeTab === 'settings' && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-bold text-slate-800 text-sm">दैनिक प्रजा जागृती लोगो</p>
              <p className="text-slate-500">नवीन लोगो अपलोड करा किंवा डिफॉल्ट लोगोवर परत या</p>
            </div>
            <div className="flex items-center gap-2">
              <label className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 font-bold text-slate-800 rounded-lg cursor-pointer">
                नवीन लोगो निवडा
                <input type="file" accept="image/*" onChange={handleLogoChange} className="hidden" />
              </label>
              {customLogo !== '/praja-jagruti-logo.jpg' && (
                <button
                  type="button"
                  onClick={() => updateCustomLogo(null)}
                  className="px-3 py-2 text-red-600 hover:bg-red-50 font-semibold rounded-lg"
                >
                  डिफॉल्ट लोगो करा
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Hotspot Mapping Modal */}
      {activeMapPage && (
        <div className="fixed inset-0 bg-slate-900/85 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-6xl w-full max-h-[94vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-sm">बातम्या मार्क करा — {activeMapPage.title}</h3>
                <p className="text-[11px] text-slate-300">
                  माउसने ड्रॅग करून बॉक्स बनवा • बॉक्स पकडून हलवा • निळ्या कोपऱ्याने लहान-मोठा करा
                </p>
              </div>
              <div className="flex items-center gap-2">
                {(activeMapPage.hotspots?.length || 0) > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAllHotspots}
                    className="bg-slate-700 hover:bg-slate-600 px-3 py-1.5 rounded-lg font-bold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    सर्व बॉक्स काढा
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMappingPageIdx(null)}
                  className="bg-red-700 hover:bg-red-600 px-3 py-1.5 rounded-lg font-bold flex items-center gap-1"
                >
                  <X className="w-4 h-4" />
                  पूर्ण झाले
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-slate-200 p-4 flex justify-center items-center">
              <div
                ref={mapStageRef}
                onMouseDown={handleMapMouseDown}
                onMouseMove={handleMapMouseMove}
                onMouseUp={handleMapMouseUp}
                onMouseLeave={handleMapMouseUp}
                className="relative bg-white shadow-lg cursor-crosshair select-none inline-block"
              >
                <img
                  src={activeMapPage.dataUrl}
                  alt={activeMapPage.title}
                  className="max-h-[78vh] w-auto block pointer-events-none"
                />
                {(activeMapPage.hotspots || []).map((spot) => (
                  <div
                    key={spot.id}
                    onMouseDown={(e) => handleSpotMouseDown(e, spot, 'move')}
                    style={{
                      left: `${spot.left}%`,
                      top: `${spot.top}%`,
                      width: `${spot.width}%`,
                      height: `${spot.height}%`,
                    }}
                    className="absolute border-2 border-emerald-600 bg-emerald-500/20 flex items-start justify-between p-1 cursor-move"
                  >
                    <span className="bg-emerald-700 text-white text-[10px] font-bold px-1.5 py-0.5 rounded truncate max-w-[75%] pointer-events-none">
                      {spot.title}
                    </span>
                    <button
                      type="button"
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteHotspot(spot.id);
                      }}
                      className="bg-red-600 text-white rounded-full w-4 h-4 flex items-center justify-center text-[10px] font-bold cursor-pointer"
                    >
                      ✕
                    </button>
                    <div
                      onMouseDown={(e) => handleSpotMouseDown(e, spot, 'resize')}
                      className="w-3.5 h-3.5 bg-blue-600 border border-white rounded-sm absolute -bottom-1.5 -right-1.5 cursor-se-resize"
                      title="बॉक्स लहान-मोठा करा"
                    />
                  </div>
                ))}
                {draftBox && (
                  <div
                    style={{
                      left: `${draftBox.left}%`,
                      top: `${draftBox.top}%`,
                      width: `${draftBox.width}%`,
                      height: `${draftBox.height}%`,
                    }}
                    className="absolute border-2 border-red-600 bg-red-500/20 pointer-events-none"
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}