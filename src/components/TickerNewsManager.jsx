import React, { useState } from 'react';
import { Trash2, Plus, Newspaper } from 'lucide-react';
import * as editionsData from '../data/editionsData';
import { useEpaper } from '../context/EpaperContext';

const EDITION_OPTIONS = editionsData.READER_EDITIONS || editionsData.ALL_EDITIONS || [];

export default function TickerNewsManager() {
  const { tickerNews = [], updateTickerNews } = useEpaper();

  const [tag, setTag] = useState('पुणे');
  const [title, setTitle] = useState('');
  const [editionId, setEditionId] = useState('pune');
  const [imageUrl, setImageUrl] = useState('');

  const handleImageFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAdd = (e) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;

    const newItem = {
      id: Date.now(),
      tag: tag.trim() || 'ताज्या बातम्या',
      title: cleanTitle,
      editionId: editionId || 'national',
      imageUrl: imageUrl || '',
    };

    updateTickerNews([newItem, ...tickerNews]);
    setTitle('');
    setImageUrl('');
  };

  const handleDelete = (id) => {
    updateTickerNews(tickerNews.filter((item) => item.id !== id));
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <Newspaper className="w-4 h-4 text-[#DC2626]" />
          <h3 className="text-sm font-extrabold text-slate-900">
            खालची बातमी पट्टी (Bottom News Ticker)
          </h3>
        </div>
        <span className="text-xs font-semibold text-slate-500">
          {tickerNews.length} बातम्या
        </span>
      </div>

      <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <input
          type="text"
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          placeholder="टॅग (उदा. पुणे / महाराष्ट्र)"
          className="md:col-span-2 bg-[#F8FAFC] border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold"
        />

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="बातमीची मथळा (Headline) लिहा..."
          className="md:col-span-5 bg-[#F8FAFC] border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold"
          required
        />

        <select
          value={editionId}
          onChange={(e) => setEditionId(e.target.value)}
          className="md:col-span-2 bg-[#F8FAFC] border border-slate-200 rounded-lg px-2.5 py-2 text-xs font-semibold"
        >
          {EDITION_OPTIONS.map((ed) => (
            <option key={ed.id} value={ed.id}>
              {ed.name}
            </option>
          ))}
        </select>

        <label className="md:col-span-2 bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-2 text-xs font-bold text-slate-700 text-center cursor-pointer truncate">
          {imageUrl ? 'फोटो निवडला ✓' : 'फोटो (Optional)'}
          <input
            type="file"
            accept="image/*"
            onChange={handleImageFile}
            className="hidden"
          />
        </label>

        <button
          type="submit"
          className="md:col-span-1 bg-[#DC2626] hover:bg-red-700 text-white rounded-lg px-3 py-2 text-xs font-bold flex items-center justify-center gap-1 transition"
        >
          <Plus size={14} />
          Add
        </button>
      </form>

      {tickerNews.length > 0 && (
        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
          {tickerNews.map((item) => (
            <div
              key={item.id}
              className="px-3.5 py-2.5 bg-[#F8FAFC] flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-10 h-10 object-cover object-top rounded border border-slate-200 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-[#DC2626] mr-2">
                    {item.tag}
                  </span>
                  <span className="text-xs font-semibold text-slate-800 truncate">
                    {item.title}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleDelete(item.id)}
                className="p-1.5 text-slate-400 hover:text-[#DC2626] rounded transition shrink-0"
                title="हटवा"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}