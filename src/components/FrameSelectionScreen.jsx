import React, { useState } from 'react';
import { synth } from '../utils/sound';
import { BUILTIN_FRAMES } from '../frames';

export const FRAME_TEMPLATES = BUILTIN_FRAMES;

export default function FrameSelectionScreen({
  filter,
  onSetFilter,
  selectedFrameId,
  onSelectFrame,
  language,
  developerFrames = []
}) {
  const allTemplates = [
    ...BUILTIN_FRAMES,
    ...developerFrames.map(f => ({
      id: f.id,
      name: f.name,
      subText: 'Special Frame',
      clipPath: 'none',
      isCustomFrame: true,
      imageUrl: f.imageUrl,
      canvasWidth: f.canvasWidth,
      canvasHeight: f.canvasHeight,
    }))
  ];

  const [currentIndex, setCurrentIndex] = useState(
    allTemplates.findIndex(t => t.id === selectedFrameId) >= 0
      ? allTemplates.findIndex(t => t.id === selectedFrameId)
      : 0
  );

  const activeTemplate = allTemplates[currentIndex];

  const handleNext = () => {
    synth.playClick();
    const nextIndex = (currentIndex + 1) % allTemplates.length;
    setCurrentIndex(nextIndex);
    onSelectFrame(allTemplates[nextIndex].id);
  };

  const handlePrev = () => {
    synth.playClick();
    const prevIndex = (currentIndex - 1 + allTemplates.length) % allTemplates.length;
    setCurrentIndex(prevIndex);
    onSelectFrame(allTemplates[prevIndex].id);
  };

  const toggleFilter = () => {
    synth.playClick();
    onSetFilter(filter === 'bw' ? 'color' : 'bw');
  };

  return (
    <div className="flex-1 flex flex-col justify-between h-full p-3 text-zinc-900 select-none">
      {/* Title */}
      <div className="text-center">
        <h2 className="title-font text-sm font-black text-zinc-800">
          {language === 'id' ? 'Bilik Pemilihan Frame' : 'Frame Selection'}
        </h2>
        <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">
          {activeTemplate.name}
          {activeTemplate.isCustomFrame && (
            <span className="ml-1 text-[7px] bg-zinc-900 text-white px-1 py-0.5 rounded">Special</span>
          )}
        </p>
      </div>

      {/* Center Carousel */}
      <div className="flex items-center justify-center gap-4 sm:gap-8 my-auto relative">
        {/* Left Arrow */}
        <button
          onClick={handlePrev}
          className="sketch-btn w-8 h-8 rounded-full flex items-center justify-center hover:bg-zinc-100 text-xs"
          title="Previous Frame"
        >
          &lt;
        </button>

        {/* Vertical Strip Preview */}
        <div className="relative">
          {/* Eye Level Pointer */}
          <div className="absolute left-[-55px] top-1/2 -translate-y-1/2 hidden md:flex items-center gap-1 select-none pointer-events-none">
            <span className="text-[7px] font-bold uppercase tracking-wider text-zinc-500">eye level</span>
            <span className="text-zinc-600 text-xs">➔</span>
          </div>

          {/* Vertical 4-Photo Strip */}
          <div className="bg-white border-3 border-zinc-900 p-2.5 flex flex-col gap-1.5 shadow-md w-28 select-none transition-all duration-300 relative overflow-hidden">
            {activeTemplate.isCustomFrame && activeTemplate.imageUrl ? (
              <img src={activeTemplate.imageUrl} className="w-full object-cover" alt={activeTemplate.name} />
            ) : (
              [0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="w-full aspect-video bg-zinc-400 border border-zinc-900 overflow-hidden"
                  style={{ clipPath: activeTemplate.clipPath }}
                ></div>
              ))
            )}
            {/* Strip Branding bottom */}
            <p className="title-font text-[5px] text-zinc-500 text-center tracking-widest mt-1">TAKE & KEEP</p>
          </div>

          {/* Price Tag Badge sticker */}
          <div className="absolute right-[-45px] top-1/3 rotate-[12deg] hidden sm:block bg-white border-2 border-dashed border-zinc-900 px-1.5 py-0.5 rounded shadow-sm text-[8px] font-black">
            $0 = 4pics
          </div>
        </div>

        {/* Right Arrow */}
        <button
          onClick={handleNext}
          className="sketch-btn w-8 h-8 rounded-full flex items-center justify-center hover:bg-zinc-100 text-xs"
          title="Next Frame"
        >
          &gt;
        </button>
      </div>

      {/* Filter Switch (b&w / color) */}
      <div className="flex flex-col items-center justify-center gap-1 mb-2">
        <div className="flex items-center gap-3">
          <span className={`text-[9px] font-extrabold transition-opacity duration-200 ${filter === 'bw' ? 'opacity-100 text-zinc-950' : 'opacity-40 text-zinc-400'}`}>
            b&w
          </span>
          {/* Custom retro sketch toggle switch */}
          <div
            onClick={toggleFilter}
            className="w-12 h-6 border-3 border-zinc-900 rounded-full bg-white relative cursor-pointer shadow-sm"
          >
            <div
              className={`w-4 h-4 border-2 border-zinc-900 rounded-full bg-zinc-900 absolute top-0.5 transition-all duration-200 ${filter === 'color' ? 'left-6 bg-white' : 'left-1'}`}
            ></div>
          </div>
          <span className={`text-[9px] font-extrabold transition-opacity duration-200 ${filter === 'color' ? 'opacity-100 text-zinc-950' : 'opacity-40 text-zinc-400'}`}>
            color
          </span>
        </div>
      </div>
    </div>
  );
}
