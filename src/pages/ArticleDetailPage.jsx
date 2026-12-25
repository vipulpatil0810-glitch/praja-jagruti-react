import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronRight, Share2, ArrowLeft } from 'lucide-react';
import { LATEST_NEWS_DATA } from '../data/latestNewsData';

export default function ArticleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const article = LATEST_NEWS_DATA.find((n) => n.id === id) || LATEST_NEWS_DATA[0];
  const relatedNews = LATEST_NEWS_DATA.filter((n) => n.id !== article.id).slice(0, 4);

  return (
    <main className="flex-1 bg-white">
      <div className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Article Column */}
        <article className="lg:col-span-2 space-y-4">
          {/* Breadcrumb */}
          <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
            <button onClick={() => navigate('/')} className="hover:text-red-700 font-semibold">
              होम
            </button>
            <ChevronRight className="w-3.5 h-3.5" />
            <button onClick={() => navigate('/latest')} className="hover:text-red-700 font-semibold">
              ताज्या बातम्या
            </button>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-red-700 font-bold">{article.category}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
            {article.title}
          </h1>

          {/* Meta & Share Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-slate-200 py-2.5 text-xs">
            <p className="text-slate-600 font-semibold">
              दैनिक प्रजा जागृती डिजिटल • <span className="text-slate-500">{article.date}</span>
            </p>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `${article.title} - वाचा दैनिक प्रजा जागृतीवर: ${window.location.href}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-1.5 rounded-lg flex items-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5" />
              WhatsApp वर शेअर करा
            </a>
          </div>

          {/* Featured Image */}
          <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
            <img src={article.image} alt={article.title} className="w-full h-auto object-cover" />
          </div>

          {/* Quick Read Box */}
          <div className="bg-red-50 border-l-4 border-red-700 p-4 rounded-r-xl">
            <p className="text-xs font-extrabold text-red-700 mb-1">थोडक्यात वाचा (Quick Read)</p>
            <p className="text-sm font-semibold text-slate-800">{article.summary}</p>
          </div>

          {/* Article Body */}
          <div className="space-y-4 text-base text-slate-800 leading-relaxed pt-2">
            {article.content.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          <button
            onClick={() => navigate('/latest')}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-4 py-2 rounded-lg"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            सर्व ताज्या बातम्या पहा
          </button>
        </article>

        {/* Right Sidebar: Related News */}
        <aside className="space-y-4">
          <h2 className="text-base font-black text-slate-900 border-b-2 border-red-700 pb-2">
            इतर महत्त्वाच्या बातम्या
          </h2>
          <div className="space-y-3.5">
            {relatedNews.map((item) => (
              <div
                key={item.id}
                onClick={() => navigate(`/news/${item.id}`)}
                className="flex gap-3 cursor-pointer group border-b border-slate-100 pb-3"
              >
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-24 h-16 object-cover rounded-lg shrink-0 border border-slate-200"
                />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-900 group-hover:text-red-700 line-clamp-2 leading-snug">
                    {item.title}
                  </p>
                  <p className="text-[10px] text-red-700 font-bold">{item.category}</p>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </main>
  );
}