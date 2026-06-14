import React, { useState, useEffect } from 'react';
import { db } from '../db';
import { synth } from '../utils/sound';
import { ArrowLeft, Trash2, Download, Eye } from 'lucide-react';

export default function GalleryScreen({ language, onBack }) {
  const [strips, setStrips] = useState([]);
  const [activeStrip, setActiveStrip] = useState(null);

  useEffect(() => {
    loadStrips();
  }, []);

  const loadStrips = async () => {
    try {
      const data = await db.printed_strips.toArray();
      // Sort newest first
      setStrips(data.reverse());
    } catch (err) {
      console.error("Gagal memuat galeri:", err);
    }
  };

  const handleDelete = async (id, e) => {
    if (e) e.stopPropagation();
    synth.playClick();
    if (!confirm(language === 'id' ? "Hapus foto strip ini?" : "Delete this photo strip?")) return;

    try {
      await db.printed_strips.delete(id);
      loadStrips();
      if (activeStrip?.id === id) setActiveStrip(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDownload = (strip, e) => {
    if (e) e.stopPropagation();
    synth.playClick();
    const link = document.createElement('a');
    link.download = `TakeAndKeep-Gallery-${strip.id}.png`;
    link.href = strip.imageData;
    link.click();
  };

  const handleView = (strip) => {
    synth.playClick();
    setActiveStrip(strip);
  };

  return (
    <div className="flex-1 flex flex-col justify-between h-full p-2 select-none text-zinc-900 w-full relative">
      {/* Header */}
      <div className="flex justify-between items-center mb-1 select-none">
        <button
          onClick={() => {
            synth.playClick();
            onBack();
          }}
          className="w-7 h-7 flex items-center justify-center bg-white border border-zinc-900 rounded-full text-zinc-900 hover:bg-zinc-100 transition-colors"
        >
          <ArrowLeft size={12} />
        </button>
        <h2 className="title-font text-xs font-black text-zinc-900">
          {language === 'id' ? 'Galeri Cetak' : 'Print Gallery'} ({strips.length})
        </h2>
        <div className="w-7"></div>
      </div>

      {/* Main Grid Area */}
      <div className="flex-1 overflow-y-auto max-h-[220px] my-auto pr-1">
        {strips.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-zinc-400 text-center py-6">
            <span className="text-xl mb-1">📂</span>
            <p className="text-[8px] font-bold">
              {language === 'id' ? 'Galeri kosong.' : 'Gallery is empty.'}
            </p>
            <p className="text-[6px]">
              {language === 'id' ? 'Cetak beberapa foto untuk disimpan di sini!' : 'Print some photo strips to see them here!'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5 p-1">
            {strips.map((strip) => (
              <div
                key={strip.id}
                onClick={() => handleView(strip)}
                className="bg-white border-2 border-zinc-900 p-1.5 rounded-md shadow-sm relative group cursor-pointer hover:translate-y-[-2px] transition-all"
              >
                <img
                  src={strip.imageData}
                  className="w-full h-24 object-contain"
                  alt={`Strip ${strip.id}`}
                />
                
                {/* Overlay actions on hover/focus */}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 rounded-sm">
                  <button
                    onClick={(e) => handleDownload(strip, e)}
                    className="p-1.5 bg-white border border-zinc-950 rounded text-zinc-900"
                    title="Download"
                  >
                    <Download size={10} />
                  </button>
                  <button
                    onClick={(e) => handleDelete(strip.id, e)}
                    className="p-1.5 bg-white border border-zinc-950 rounded text-red-600"
                    title="Delete"
                  >
                    <Trash2 size={10} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Preview Modal Overlay (Inside CRT screen) */}
      {activeStrip && (
        <div className="absolute inset-0 bg-white/95 z-50 flex flex-col p-3 border-2 border-zinc-900 rounded-lg animate-fadeIn">
          {/* Modal Header */}
          <div className="flex justify-between items-center mb-1">
            <span className="text-[7px] text-zinc-500 font-bold">
              {new Date(activeStrip.createdAt).toLocaleString(language === 'id' ? 'id-ID' : 'en-US')}
            </span>
            <button
              onClick={() => {
                synth.playClick();
                setActiveStrip(null);
              }}
              className="text-[9px] font-black border-2 border-zinc-900 bg-white px-2 py-0.5 rounded"
            >
              Close
            </button>
          </div>
          
          {/* Modal Body Preview */}
          <div className="flex-1 flex gap-3 items-center justify-center overflow-hidden">
            <div className="bg-white border-2 border-zinc-900 p-2 shadow-md max-w-[130px]">
              <img src={activeStrip.imageData} className="max-h-[170px] object-contain" alt="Selected Preview" />
            </div>
            
            <div className="flex flex-col gap-1.5 text-left text-[9px] font-extrabold text-zinc-700">
              <p className="text-[7px] text-zinc-400 font-bold uppercase">Details</p>
              <p>Filter: {activeStrip.filter.toUpperCase()}</p>
              <p>Text: "{activeStrip.customText || 'TAKE & KEEP STUDIO'}"</p>
              
              <div className="flex gap-1.5 mt-2">
                <button
                  onClick={(e) => handleDownload(activeStrip, e)}
                  className="px-3 py-1 bg-zinc-900 text-white border border-zinc-900 rounded text-[8px]"
                >
                  Download
                </button>
                <button
                  onClick={(e) => handleDelete(activeStrip.id, e)}
                  className="px-3 py-1 bg-white border border-zinc-900 text-red-600 rounded text-[8px]"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
