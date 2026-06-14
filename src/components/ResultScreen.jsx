import React, { useState } from 'react';
import { Download, Share2, Printer, RotateCcw } from 'lucide-react';
import { synth } from '../utils/sound';

export default function ResultScreen({
  language,
  printedStripData,
  onRestart,
  customText,
  onShareToForum
}) {
  const [toastMsg, setToastMsg] = useState(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg(null);
    }, 2500);
  };

  const handleDownload = () => {
    synth.playClick();
    if (!printedStripData) return;

    try {
      const link = document.createElement('a');
      link.download = `TakeAndKeep-${Date.now()}.png`;
      link.href = printedStripData;
      link.click();
      showToast(language === 'id' ? '✅ Berhasil didownload!' : '✅ Download complete!');
    } catch (err) {
      console.error(err);
      showToast(language === 'id' ? '❌ Gagal mengunduh gambar.' : '❌ Failed to download.');
    }
  };

  const handleShare = async () => {
    synth.playClick();
    if (!printedStripData) return;

    // Convert dataURL to file for Web Share API if supported
    try {
      if (navigator.share) {
        const response = await fetch(printedStripData);
        const blob = await response.blob();
        const file = new File([blob], 'TakeAndKeep.png', { type: 'image/png' });

        await navigator.share({
          files: [file],
          title: 'Take & Keep Photobooth',
          text: 'Lihat jepretan strip fotoku dari Take & Keep Photobooth!'
        });
        showToast(language === 'id' ? '✅ Berhasil dibagikan!' : '✅ Shared successfully!');
      } else {
        // Fallback: Copy dummy share link to clipboard
        const dummyUrl = window.location.href;
        await navigator.clipboard.writeText(dummyUrl);
        showToast(language === 'id' ? '📋 Link disalin ke clipboard!' : '📋 Link copied to clipboard!');
      }
    } catch (err) {
      console.error(err);
      // Fallback copy
      try {
        await navigator.clipboard.writeText(window.location.href);
        showToast(language === 'id' ? '📋 Link disalin!' : '📋 Link copied!');
      } catch (clipErr) {
        showToast(language === 'id' ? '❌ Gagal membagikan.' : '❌ Sharing failed.');
      }
    }
  };

  const handlePrint = () => {
    synth.playClick();
    
    // Create an iframe to print the image cleanly without headers/footers
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.write(`
      <html>
        <head>
          <title>Print Photo Strip</title>
          <style>
            body {
              margin: 0;
              display: flex;
              justify-content: center;
              align-items: center;
              height: 100vh;
            }
            img {
              max-height: 100%;
              max-width: 100%;
              object-fit: contain;
            }
            @page {
              size: auto;
              margin: 0mm;
            }
          </style>
        </head>
        <body>
          <img src="${printedStripData}" onload="window.print();" />
        </body>
      </html>
    `);
    doc.close();

    // Remove the iframe after printing is dismissed
    iframe.contentWindow.addEventListener('afterprint', () => {
      document.body.removeChild(iframe);
    });
  };

  return (
    <div className="flex-1 flex flex-col justify-between h-full p-2 select-none text-zinc-900 w-full max-w-sm mx-auto">
      {/* Toast Alert */}
      {toastMsg && (
        <div className="fixed top-8 left-1/2 -translate-x-1/2 bg-white border-2 border-zinc-900 px-5 py-2 rounded-lg shadow-md z-[999] text-[10px] font-black">
          {toastMsg}
        </div>
      )}

      {/* Header */}
      <div className="text-center mt-1">
        <h2 className="title-font text-base font-black text-zinc-800">
          {language === 'id' ? '🎉 Foto Kamu Siap!' : '🎉 Photo is Ready!'}
        </h2>
        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mt-0.5">
          {language === 'id' ? 'Simpan, cetak, atau bagikan kenanganmu' : 'Save, print, or share your memory'}
        </p>
      </div>

      {/* Preview Card */}
      <div className="flex-1 flex items-center justify-center my-auto py-2">
        <div className="bg-white border-2 border-zinc-900 p-2.5 shadow-md rotate-[-1deg] hover:rotate-0 transition-transform max-h-[200px] overflow-hidden max-w-[140px] flex justify-center items-center">
          {printedStripData ? (
            <img src={printedStripData} className="max-h-[185px] object-contain" alt="Final Print Strip" />
          ) : (
            <div className="w-20 h-36 bg-zinc-100 animate-pulse"></div>
          )}
        </div>
      </div>

      {/* Action Grid Buttons */}
      <div className="grid grid-cols-2 gap-2.5 mt-2">
        <button
          onClick={handleDownload}
          className="sketch-btn sketch-btn-dark py-2 px-3 rounded-xl text-[11px] flex flex-col items-center justify-center gap-1.5"
        >
          <Download size={16} />
          <span>Download HD</span>
        </button>

        <button
          onClick={handleShare}
          className="sketch-btn py-2 px-3 rounded-xl text-[11px] flex flex-col items-center justify-center gap-1.5"
        >
          <Share2 size={16} />
          <span>Share</span>
        </button>

        <button
          onClick={handlePrint}
          className="sketch-btn py-2 px-3 rounded-xl text-[11px] flex flex-col items-center justify-center gap-1.5"
        >
          <Printer size={16} />
          <span>Print</span>
        </button>

        <button
          onClick={() => {
            synth.playClick();
            onRestart();
          }}
          className="sketch-btn py-2 px-3 rounded-xl text-[11px] flex flex-col items-center justify-center gap-1.5"
        >
          <RotateCcw size={16} />
          <span>{language === 'id' ? 'Mulai Ulang' : 'Restart'}</span>
        </button>
      </div>
    </div>
  );
}
