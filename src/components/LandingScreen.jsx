import React from 'react';
import logoImg from '../assets/logo.png';

export default function LandingScreen({ onStart, onViewGallery, onViewForum, onOpenAdmin, language }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4 text-center select-none">
      {/* Logo */}
      <img src={logoImg} alt="Take & Keep" className="w-28 h-28 object-contain mb-4" />

      {/* Title */}
      <h2 className="title-font text-2xl font-black text-zinc-900 mb-1">
        {language === 'id' ? 'Selamat Datang!' : 'Welcome!'}
      </h2>
      <p className="text-xs text-zinc-500 font-bold max-w-[280px] leading-relaxed mb-6">
        {language === 'id' 
          ? 'Masuk ke bilik foto virtual kami. Pilih frame, jepret momen terbaikmu, dan bawa pulang hasilnya!' 
          : 'Step into our virtual photobooth. Choose a frame, capture your best poses, and save your memories!'}
      </p>

      {/* Buttons */}
      <div className="flex flex-col gap-3 w-full max-w-[240px]">
        <button
          onClick={onStart}
          className="start-btn text-zinc-950 font-black tracking-wide border-3 border-zinc-900 rounded-xl"
        >
          {language === 'id' ? 'MULAI SESI' : 'START SESSION'}
        </button>

        <button
          onClick={onViewGallery}
          className="sketch-btn py-2 text-xs rounded-xl"
        >
          {language === 'id' ? '📂 LIHAT GALERI FOTO' : '📂 VIEW PHOTO GALLERY'}
        </button>
      </div>

      {/* Status banner */}
      <div className="mt-8 flex items-center justify-center gap-4 text-[9px] font-bold text-zinc-400 uppercase tracking-widest">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-green-500"></span>
          <span>Online</span>
        </div>
        <span>•</span>
        <span>Rp. 0 = 4 Pics</span>
      </div>
    </div>
  );
}
