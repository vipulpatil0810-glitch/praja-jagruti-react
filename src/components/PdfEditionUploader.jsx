import React, { useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { renderPdfToCompressedPages, getPagesPayloadBytes } from '../utils/pdfCompression';
import { useEpaper } from '../context/EpaperContext';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const MAX_TIDB_BYTES = 5_800_000; // ~5.53 MB (TiDB single-entry limit ~6 MB ke neeche)

export default function PdfEditionUploader({
  defaultEditionId = 'national',
  defaultPublishDate = '2026-12-18',
  onUploaded,
}) {
  const { saveEditionPages } = useEpaper();

  const [editionId, setEditionId] = useState(defaultEditionId);
  const [publishDate, setPublishDate] = useState(defaultPublishDate);
  const [selectedFile, setSelectedFile] = useState(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setError('');
    setStatus('');
    setSelectedFile(file);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setError('');
    setStatus('');

    if (!selectedFile) {
      setError('Pehle ek PDF file select karo.');
      return;
    }

    if (typeof saveEditionPages !== 'function') {
      setError('EpaperContext mein saveEditionPages function nahi mila.');
      return;
    }

    setIsUploading(true);

    try {
      setStatus('PDF read ho rahi hai...');
      const arrayBuffer = await selectedFile.arrayBuffer();

      const loadingTask = pdfjsLib.getDocument({
        data: arrayBuffer,
        useWorkerFetch: true,
        isEvalSupported: false,
      });

      const pdfDoc = await loadingTask.promise;
      setStatus(`Total ${pdfDoc.numPages} pages compress ho rahe hain...`);

      const pages = await renderPdfToCompressedPages(pdfDoc, {
        maxTotalBytes: 5_200_000,
      });

      if (!Array.isArray(pages) || pages.length === 0) {
        throw new Error('PDF se koi page render nahi ho paya.');
      }

      const payloadBytes = getPagesPayloadBytes(pages);
      const sizeMb = (payloadBytes / 1024 / 1024).toFixed(2);

      if (payloadBytes > MAX_TIDB_BYTES) {
        throw new Error(
          `Compressed payload (${sizeMb} MB) abhi bhi TiDB limit (~5.5 MB) se bada hai. Pages kam karo ya object storage use karo.`
        );
      }

      setStatus(`TiDB Cloud mein save ho raha hai (${pages.length} pages, ${sizeMb} MB)...`);

      await saveEditionPages(editionId, pages, {
        publishDate,
        sourceFileName: selectedFile.name,
      });

      setStatus(`Success: ${pages.length} pages (${sizeMb} MB) save ho gaye.`);
      if (typeof onUploaded === 'function') {
        onUploaded({ editionId, publishDate, pageCount: pages.length, sizeMb });
      }
    } catch (err) {
      console.error('PDF upload failed:', err);
      setError(err?.message || 'PDF upload fail ho gaya.');
      setStatus('');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <form onSubmit={handleUpload} className="space-y-4 rounded-lg border p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          <span>Edition ID</span>
          <input
            type="text"
            value={editionId}
            onChange={(e) => setEditionId(e.target.value)}
            disabled={isUploading}
            className="rounded border px-3 py-2"
            required
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span>Publish Date</span>
          <input
            type="date"
            value={publishDate}
            onChange={(e) => setPublishDate(e.target.value)}
            disabled={isUploading}
            className="rounded border px-3 py-2"
            required
          />
        </label>
      </div>

      <label className="flex flex-col gap-1 text-sm">
        <span>E-Paper PDF</span>
        <input
          type="file"
          accept="application/pdf,.pdf"
          onChange={handleFileChange}
          disabled={isUploading}
          className="rounded border px-3 py-2"
        />
      </label>

      <button
        type="submit"
        disabled={isUploading || !selectedFile}
        className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {isUploading ? 'Uploading...' : 'Upload to TiDB'}
      </button>

      {status && <p className="text-sm text-emerald-700">{status}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}