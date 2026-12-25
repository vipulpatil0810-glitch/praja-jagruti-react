import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200 mt-10 pb-20 text-slate-700">
      <div className="max-w-7xl mx-auto px-4 py-7 space-y-4 text-center">
        <div className="space-y-1 text-xs">
          <p>
            For any queries or feedback email us on{' '}
            <a
              href="mailto:feedback@prajajagruti.in"
              className="font-bold text-[#DC2626] hover:underline"
            >
              feedback@prajajagruti.in
            </a>
          </p>
          <p>
            For advertisements on this page please email us on{' '}
            <a
              href="mailto:ads@prajajagruti.in"
              className="font-bold text-[#DC2626] hover:underline"
            >
              ads@prajajagruti.in
            </a>
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-semibold text-slate-600">
          <Link to="/" className="hover:text-[#DC2626]">मुख्य पान</Link>
          <span>•</span>
          <Link to="/reader/pune" className="hover:text-[#DC2626]">पुणे आवृत्ती</Link>
          <span>•</span>
          <Link to="/reader/mumbai" className="hover:text-[#DC2626]">मुंबई आवृत्ती</Link>
          <span>•</span>
          <Link to="/reader/national" className="hover:text-[#DC2626]">राष्ट्रीय आवृत्ती</Link>
        </div>

        <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 space-y-1">
          <p className="font-semibold text-slate-700">
            दैनिक प्रजा जागृती • पुणे, महाराष्ट्र, भारत
          </p>
          <p>Copyright © 2026 Dainik Praja Jagruti. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}