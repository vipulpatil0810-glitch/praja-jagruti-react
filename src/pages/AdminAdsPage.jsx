import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Megaphone,
  Newspaper,
  Home,
  LogOut,
  Trash2,
  Eye,
  Play,
  Pause,
  CheckCircle2,
  AlertCircle,
  Clock,
  Video,
  Mic,
  Image as ImageIcon,
  Lock,
} from 'lucide-react';
import { useEpaper } from '../context/EpaperContext';

const ADMIN_PASSWORD = 'praja2026';

export default function AdminAdsPage() {
  const { adsList, updateAdsList, selectedDate } = useEpaper();
  const navigate = useNavigate();

  const [isAuthenticated, setIsAuthenticated] = useState(
    () => sessionStorage.getItem('dpj_admin_auth') === 'true'
  );
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [previewAd, setPreviewAd] = useState(null);

  const [adForm, setAdForm] = useState({
    clientName: '',
    phone: '',
    adType: 'Image',
    placement: 'Top Banner',
    durationDays: '7',
    startDate: selectedDate || '2026-12-30',
    amount: '',
    status: 'Active',
    mediaUrl: '',
    mediaName: '',
  });

  const handleLogin = (e) => {
    e.preventDefault();
    if (passwordInput === ADMIN_PASSWORD) {
      sessionStorage.setItem('dpj_admin_auth', 'true');
      setIsAuthenticated(true);
      setLoginError('');
    } else {
      setLoginError('चुकीचा पासवर्ड! कृपया पुन्हा प्रयत्न करा.');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('dpj_admin_auth');
    setIsAuthenticated(false);
    setPasswordInput('');
  };

  if (!isAuthenticated) {
    return (
      <main className="min-h-screen bg-slate-100 flex items-center justify-center px-4 py-12">
        <form
          onSubmit={handleLogin}
          className="bg-white border border-slate-200 rounded-2xl shadow-lg max-w-sm w-full p-6 space-y-4"
        >
          <div className="text-center">
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-700 flex items-center justify-center mx-auto mb-3">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">दैनिक प्रजा जागृती</h2>
            <p className="text-xs text-slate-500 mt-1">जाहिरात व्यवस्थापन (Ads Manager) लॉगिन</p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Admin पासवर्ड</label>
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="पासवर्ड टाका..."
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-red-700"
              required
            />
            {loginError && <p className="text-xs text-red-600 font-semibold mt-1.5">{loginError}</p>}
          </div>

          <button
            type="submit"
            className="w-full bg-red-700 hover:bg-red-800 text-white font-bold py-2.5 rounded-lg text-xs transition"
          >
            Ads Manager उघडा
          </button>
        </form>
      </main>
    );
  }

  const getAdHealth = (ad) => {
    const start = new Date(`${ad.startDate}T00:00:00`);
    const end = new Date(start);
    end.setDate(start.getDate() + Number(ad.durationDays || 1));
    const today = new Date();
    const diffDays = Math.ceil((end - today) / (1000 * 60 * 60 * 24));

    if (ad.status === 'Paused') {
      return { label: 'थांबवलेली (Paused)', color: 'bg-amber-50 text-amber-700 border-amber-200', daysLeft: diffDays };
    }
    if (ad.status === 'Pending') {
      return { label: 'पेंडिंग (Pending)', color: 'bg-slate-100 text-slate-600 border-slate-200', daysLeft: diffDays };
    }
    if (diffDays <= 0) {
      return { label: 'वेळ संपली (Expired)', color: 'bg-red-50 text-red-700 border-red-200', daysLeft: 0 };
    }
    return { label: 'सही चालू आहे (Live)', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', daysLeft: diffDays };
  };

  const handleAdMediaChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setAdForm((prev) => ({
        ...prev,
        mediaUrl: ev.target.result,
        mediaName: file.name,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleAddAd = (e) => {
    e.preventDefault();
    if (!adForm.clientName.trim()) return;
    const newAd = {
      id: Date.now(),
      ...adForm,
      views: 0,
    };
    updateAdsList([newAd, ...adsList]);
    setAdForm({
      clientName: '',
      phone: '',
      adType: 'Image',
      placement: 'Top Banner',
      durationDays: '7',
      startDate: selectedDate || '2026-12-30',
      amount: '',
      status: 'Active',
      mediaUrl: '',
      mediaName: '',
    });
  };

  const toggleAdStatus = (id) => {
    updateAdsList(
      adsList.map((ad) =>
        ad.id === id
          ? { ...ad, status: ad.status === 'Active' ? 'Paused' : 'Active' }
          : ad
      )
    );
  };

  const addTestView = (id) => {
    updateAdsList(
      adsList.map((ad) =>
        ad.id === id ? { ...ad, views: (ad.views || 0) + 1 } : ad
      )
    );
  };

  const handleDeleteAd = (id) => {
    if (window.confirm('तुम्हाला ही जाहिरात कायमची डिलीट करायची आहे का?')) {
      updateAdsList(adsList.filter((ad) => ad.id !== id));
    }
  };

  const totalAds = adsList.length;
  const activeAds = adsList.filter((ad) => ad.status === 'Active').length;
  const totalViews = adsList.reduce((sum, ad) => sum + Number(ad.views || 0), 0);
  const totalRevenue = adsList.reduce((sum, ad) => sum + Number(ad.amount || 0), 0);

  return (
    <main className="min-h-screen bg-slate-100 py-6 px-4 text-xs">
      <div className="max-w-6xl mx-auto space-y-5">
        {/* Top Admin Header */}
        <div className="bg-slate-900 text-white rounded-2xl px-6 py-4 shadow-md flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-extrabold tracking-wide">
              दैनिक प्रजा जागृती — जाहिरात व्यवस्थापन (Ads Manager)
            </h1>
            <p className="text-xs text-slate-400">
              कोणाची जाहिरात चालू आहे, किती दिवस बाकी आहेत, किती Views आले आणि लाईव्ह स्थिती पहा
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => navigate('/admin')}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold px-3 py-2 rounded-lg flex items-center gap-1.5"
            >
              <Newspaper className="w-3.5 h-3.5" />
              ई-पेपर अपलोड
            </button>
            <button
              onClick={() => navigate('/')}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold px-3 py-2 rounded-lg flex items-center gap-1.5"
            >
              <Home className="w-3.5 h-3.5" />
              वेबसाइट पहा
            </button>
            <button
              onClick={handleLogout}
              className="bg-red-700 hover:bg-red-600 text-white font-bold px-3.5 py-2 rounded-lg flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              लॉगआउट
            </button>
          </div>
        </div>

        {/* Analytics Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <p className="text-slate-500 font-semibold">एकूण जाहिराती (Total Ads)</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{totalAds}</p>
          </div>
          <div className="bg-white border border-emerald-200 rounded-xl p-4 shadow-sm">
            <p className="text-emerald-700 font-semibold">सध्या चालू (Live Active)</p>
            <p className="text-2xl font-black text-emerald-700 mt-1">{activeAds}</p>
          </div>
          <div className="bg-white border border-blue-200 rounded-xl p-4 shadow-sm">
            <p className="text-blue-700 font-semibold">एकूण Views</p>
            <p className="text-2xl font-black text-blue-700 mt-1">{totalViews}</p>
          </div>
          <div className="bg-white border border-red-200 rounded-xl p-4 shadow-sm">
            <p className="text-red-700 font-semibold">एकूण कमाई (Revenue)</p>
            <p className="text-2xl font-black text-red-700 mt-1">₹{totalRevenue.toLocaleString('en-IN')}</p>
          </div>
        </div>

        {/* Add New Ad Form */}
        <form
          onSubmit={handleAddAd}
          className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4"
        >
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-red-700" />
            नवीन जाहिरात जोडा (Add Client Ad)
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">क्लायंटचे नाव *</label>
              <input
                type="text"
                value={adForm.clientName}
                onChange={(e) => setAdForm({ ...adForm, clientName: e.target.value })}
                placeholder="उदा. श्री गणेश ज्वेलर्स"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-red-700"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">मोबाईल नंबर</label>
              <input
                type="tel"
                value={adForm.phone}
                onChange={(e) => setAdForm({ ...adForm, phone: e.target.value })}
                placeholder="98XXXXXXXX"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-red-700"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">जाहिरातीचा प्रकार</label>
              <select
                value={adForm.adType}
                onChange={(e) => setAdForm({ ...adForm, adType: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold"
              >
                <option value="Image">इमेज / बॅनर (Image)</option>
                <option value="Video">व्हिडिओ जाहिरात (Video)</option>
                <option value="Audio">ऑडिओ जाहिरात (Audio)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">कुठे दाखवायची? (Placement)</label>
              <select
                value={adForm.placement}
                onChange={(e) => setAdForm({ ...adForm, placement: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold text-red-700"
              >
                <option value="Top Banner">वरील बॅनर (Top Banner)</option>
                <option value="Bottom Banner">खालचा बॅनर (Bottom Banner)</option>
                <option value="Left Sidebar">डावी बाजू (Left Sidebar)</option>
                <option value="Right Sidebar">उजवी बाजू (Right Sidebar)</option>
                <option value="Article View">बातमी पॉपअप (Article View)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">किती दिवस चालवायची?</label>
              <select
                value={adForm.durationDays}
                onChange={(e) => setAdForm({ ...adForm, durationDays: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold"
              >
                <option value="1">1 दिवस</option>
                <option value="3">3 दिवस</option>
                <option value="7">7 दिवस (1 आठवडा)</option>
                <option value="15">15 दिवस</option>
                <option value="30">30 दिवस (1 महिना)</option>
                <option value="90">90 दिवस (3 महिने)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">सुरू होण्याची तारीख</label>
              <input
                type="date"
                value={adForm.startDate}
                onChange={(e) => setAdForm({ ...adForm, startDate: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">रक्कम (₹ Amount)</label>
              <input
                type="number"
                value={adForm.amount}
                onChange={(e) => setAdForm({ ...adForm, amount: e.target.value })}
                placeholder="उदा. 2500"
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                फाइल अपलोड करा (Image / Video / Audio)
              </label>
              <input
                type="file"
                accept={
                  adForm.adType === 'Video'
                    ? 'video/*'
                    : adForm.adType === 'Audio'
                    ? 'audio/*'
                    : 'image/*'
                }
                onChange={handleAdMediaChange}
                className="w-full border border-slate-300 rounded-lg px-3 py-1.5 bg-slate-50"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-red-700 hover:bg-red-800 text-white font-bold px-5 py-2.5 rounded-lg"
            >
              जाहिरात सुरू करा (Save Ad)
            </button>
          </div>
        </form>

        {/* Running Ads Table */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
          <h3 className="text-sm font-extrabold text-slate-900 mb-4">
            सर्व जाहिरातींची लाईव्ह स्थिती ({adsList.length})
          </h3>

          {adsList.length === 0 ? (
            <p className="text-slate-500 text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              अजून कोणतीही जाहिरात जोडलेली नाही. वरून नवीन जाहिरात जोडा.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 px-3">क्लायंट</th>
                    <th className="py-2.5 px-3">जागा (Placement)</th>
                    <th className="py-2.5 px-3">प्रकार</th>
                    <th className="py-2.5 px-3">वेळ / बाकी दिवस</th>
                    <th className="py-2.5 px-3">Views</th>
                    <th className="py-2.5 px-3">रक्कम</th>
                    <th className="py-2.5 px-3">स्थिती (Status)</th>
                    <th className="py-2.5 px-3 text-right">अॅक्शन</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {adsList.map((ad) => {
                    const health = getAdHealth(ad);
                    return (
                      <tr key={ad.id} className="hover:bg-slate-50">
                        <td className="py-3 px-3">
                          <p className="font-bold text-slate-900">{ad.clientName}</p>
                          {ad.phone && <p className="text-[11px] text-slate-500">{ad.phone}</p>}
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-1 rounded bg-red-50 text-red-700 font-bold text-[11px]">
                            {ad.placement || 'Right Sidebar'}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 font-bold text-slate-700">
                            {ad.adType === 'Video' && <Video className="w-3.5 h-3.5 text-red-600" />}
                            {ad.adType === 'Audio' && <Mic className="w-3.5 h-3.5 text-blue-600" />}
                            {ad.adType === 'Image' && <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />}
                            {ad.adType}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-slate-800">{ad.durationDays} दिवस ({ad.startDate})</p>
                          <p className="text-[11px] text-slate-500">
                            बाकी दिवस: {health.daysLeft > 0 ? `${health.daysLeft} दिवस` : 'संपले'}
                          </p>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-blue-700 flex items-center gap-1">
                              <Eye className="w-3.5 h-3.5" />
                              {ad.views || 0}
                            </span>
                            <button
                              onClick={() => addTestView(ad.id)}
                              className="text-[10px] bg-blue-50 hover:bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-bold"
                              title="Test +1 View"
                            >
                              +1
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-bold text-slate-900">
                          {ad.amount ? `₹${ad.amount}` : '-'}
                        </td>
                        <td className="py-3 px-3">
                          <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border ${health.color}`}>
                            {health.label.includes('सही') && <CheckCircle2 className="w-3 h-3" />}
                            {health.label.includes('वेळ') && <AlertCircle className="w-3 h-3" />}
                            {health.label.includes('थांबवलेली') && <Clock className="w-3 h-3" />}
                            {health.label}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center justify-end gap-1.5">
                            {ad.mediaUrl && (
                              <button
                                onClick={() => setPreviewAd(ad)}
                                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded font-bold text-slate-700"
                              >
                                पहा
                              </button>
                            )}
                            <button
                              onClick={() => toggleAdStatus(ad.id)}
                              className={`p-1.5 rounded-lg border ${
                                ad.status === 'Active'
                                  ? 'text-amber-700 bg-amber-50 border-amber-200 hover:bg-amber-100'
                                  : 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                              }`}
                              title={ad.status === 'Active' ? 'थांबवा (Pause)' : 'पुन्हा चालू करा'}
                            >
                              {ad.status === 'Active' ? (
                                <Pause className="w-3.5 h-3.5" />
                              ) : (
                                <Play className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              onClick={() => handleDeleteAd(ad.id)}
                              className="p-1.5 text-red-600 bg-red-50 border border-red-200 hover:bg-red-100 rounded-lg"
                              title="Delete Ad"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Media Preview Modal */}
      {previewAd && (
        <div className="fixed inset-0 bg-slate-900/75 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="px-5 py-3 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">{previewAd.clientName} ({previewAd.adType})</h3>
              <button onClick={() => setPreviewAd(null)} className="font-bold">
                ✕
              </button>
            </div>
            <div className="p-5 flex justify-center bg-slate-50">
              {previewAd.adType === 'Image' && (
                <img src={previewAd.mediaUrl} alt={previewAd.clientName} className="max-h-80 rounded shadow" />
              )}
              {previewAd.adType === 'Video' && (
                <video src={previewAd.mediaUrl} controls className="w-full max-h-80 rounded shadow" />
              )}
              {previewAd.adType === 'Audio' && (
                <audio src={previewAd.mediaUrl} controls className="w-full" />
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}