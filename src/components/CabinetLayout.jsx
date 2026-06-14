import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { synth } from '../utils/sound';

export default function CabinetLayout({
  children,
  curtainsOpen,
  onToggleCurtains,
  coinInserted,
  onInsertCoin,
  onPressEnter,
  muted,
  onToggleMute,
  language,
  onChangeLanguage,
  isPrinting,
  printedStripData
}) {
  const handleCurtainClick = (e) => {
    if (e) e.stopPropagation();
    if (!curtainsOpen) {
      synth.playChime();
      onToggleCurtains(true);
    }
  };

  const handleCoinClick = () => {
    if (!coinInserted) {
      synth.playCoin();
      onInsertCoin();
    }
  };

  const handleEnterClick = () => {
    synth.playClick();
    onPressEnter();
  };

  return (
    <div className="relative z-10 w-full max-w-4xl mx-auto px-4 py-6 flex-1 flex flex-col justify-center items-center gap-4">
      {/* SVG Clip Paths definitions for the custom frame shapes */}
      <svg className="absolute w-0 h-0" width="0" height="0">
        <defs>
          {/* Heart shape scaled to 0-1 */}
          <clipPath id="heart-clip" clipPathUnits="objectBoundingBox">
            <path d="M 0.5 0.88 C 0.4 0.76 0 0.5 0 0.3 C 0 0.13 0.14 0 0.31 0 C 0.43 0 0.5 0.08 0.5 0.08 C 0.5 0.08 0.57 0 0.69 0 C 0.86 0 1 0.13 1 0.3 C 1 0.5 0.6 0.76 0.5 0.88 Z" />
          </clipPath>
          {/* Star shape scaled to 0-1 */}
          <clipPath id="star-clip" clipPathUnits="objectBoundingBox">
            <polygon points="0.5 0.02, 0.64 0.38, 0.98 0.38, 0.7 0.58, 0.81 0.95, 0.5 0.72, 0.19 0.95, 0.3 0.58, 0.02 0.38, 0.36 0.38" />
          </clipPath>
          {/* Perfect Circle scaled to 0-1 */}
          <clipPath id="circle-clip" clipPathUnits="objectBoundingBox">
            <circle cx="0.5" cy="0.5" r="0.48" />
          </clipPath>
          {/* Wobbly hand-drawn doodle box scaled to 0-1 */}
          <clipPath id="doodle-clip" clipPathUnits="objectBoundingBox">
            <path d="M 0.03 0.03 C 0.22 0.01 0.78 0.05 0.97 0.03 C 0.99 0.23 0.96 0.78 0.98 0.97 C 0.78 0.99 0.22 0.95 0.03 0.97 C 0.01 0.78 0.04 0.22 0.03 0.03 Z" />
          </clipPath>
        </defs>
      </svg>

      {/* Brand Header */}
      <header className="text-center select-none">
        <div className="flex items-center justify-center gap-1.5 sm:gap-2">
          <div className="w-8 h-8 sm:w-10 sm:h-10 bg-white border-3 border-zinc-900 rounded-xl flex items-center justify-center text-zinc-900 shadow-sm rotate-3 animate-pulse">
            <span className="font-bold text-sm sm:text-lg">📸</span>
          </div>
          <span className="title-font text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
            Take &<span className="text-zinc-700">Keep.</span>
          </span>
        </div>
        <p className="text-[8px] sm:text-[10px] text-zinc-500 font-bold uppercase tracking-widest mt-1">
          {language === 'id' ? 'Bilik Foto Sketsa Retro' : 'Retro Sketch Photobooth'}
        </p>
      </header>

      {/* Main Cabinet Wrapper */}
      <div className="cabinet-container w-full">
        {/* Header LEDs */}
        <div className="cabinet-header flex justify-between items-center px-6">
          <div className="flex gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-zinc-900 animate-ping"></span>
            <span className="w-2.5 h-2.5 rounded-full border border-zinc-900 bg-white"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-zinc-300"></span>
          </div>
          <div className="cabinet-logo select-none">TAKE & KEEP</div>
          <div className="w-6"></div> {/* Spacer */}
        </div>

        {/* Booth Screen & Curtains */}
        <div className="cabinet-booth relative">
          {/* Curtains overlay */}
          <div
            className={`curtain-container ${curtainsOpen ? 'open' : ''}`}
            onClick={handleCurtainClick}
          >
            <div className="curtain-left flex items-center justify-end pr-4 text-zinc-900/10 select-none">
              <span className="text-xl font-bold animate-pulse">&lt;</span>
            </div>
            <div className="curtain-right flex items-center justify-start pl-4 text-zinc-900/10 select-none">
              <span className="text-xl font-bold animate-pulse">&gt;</span>
            </div>

            {/* Click to Enter Tag */}
            {!curtainsOpen && (
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-40">
                <div
                  className="bg-white px-5 py-3 rounded-xl shadow-xl border-3 border-zinc-950 text-center transform -rotate-1 animate-bounce pointer-events-auto cursor-pointer"
                  onClick={handleCurtainClick}
                >
                  <h2 className="title-font text-sm font-black text-zinc-900">
                    {language === 'id' ? 'Ketuk untuk Masuk' : 'Tap to Enter'}
                  </h2>
                  <p className="text-[8px] text-zinc-400 font-bold mt-0.5">
                    {language === 'id' ? 'Buka tirai bilik foto' : 'Slide curtains open'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* CRT Screen inside Curtains */}
          <div className="booth-interior">
            {/* Camera Lens */}
            <div className="camera-lens-fixture select-none">
              <div className="camera-lens"></div>
              <div className={`camera-led ${curtainsOpen && !isPrinting ? 'active' : ''}`}></div>
            </div>

            {/* Monitor Bezel */}
            <div className="monitor-bezel">
              <div className="monitor-screen p-2.5 sm:p-4 flex flex-col">
                {curtainsOpen ? (
                  <div className="fade-in-screen flex-1 flex flex-col">
                    {children}
                  </div>
                ) : (
                  // Locked Screen when curtains closed
                  <div className="flex-1 flex flex-col items-center justify-center p-6 text-center select-none">
                    <span className="text-4xl mb-2">🔒</span>
                    <h3 className="title-font font-black text-xs text-zinc-900 tracking-wider uppercase">
                      {language === 'id' ? 'Bilik Tertutup' : 'Booth Closed'}
                    </h3>
                    <p className="text-[10px] text-zinc-500 mt-1">
                      {language === 'id'
                        ? 'Ketuk tirai di atas untuk masuk dan mengaktifkan kamera!'
                        : 'Tap the curtains above to enter and activate the camera!'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Lower Cabinet Panel */}
        <div className="cabinet-panel select-none">
          {/* Printer Output Slot */}
          <div className="printer-slot-container">
            <div className="printer-slot">
              {/* Printed photo strip sitting in slot after printing */}
              <div className={`printed-strip-holder ${isPrinting ? 'printing' : ''}`}>
                {printedStripData && !isPrinting && (
                  <div className="bg-white border-2 border-zinc-900 p-1 shadow-md rotate-[-2deg] max-w-[90px] mx-auto scale-90">
                    <img src={printedStripData} className="w-full object-contain" alt="Printed strip" />
                    <p className="title-font text-[5px] text-zinc-400 text-center tracking-widest mt-1">TAKE & KEEP</p>
                  </div>
                )}
                {isPrinting && (
                  <div className="flex flex-col items-center gap-1 py-1">
                    <div className="w-14 bg-zinc-200 border border-zinc-400 animate-pulse" style={{ height: '60px' }}></div>
                  </div>
                )}
              </div>
            </div>
            <span className="text-[7px] text-zinc-500 font-black uppercase tracking-widest mt-1">
              {language === 'id' ? 'OUTPUT FOTO' : 'PHOTO OUTPUT'}
            </span>

            {/* Basket removed at user's request */}
          </div>

          {/* Console controls */}
          <div className="control-panel">
            {/* Price sticker */}
            <div className="price-sticker font-black text-center select-none">
              Rp. 0
              <span className="text-[5px] uppercase block tracking-tighter">4 Pics</span>
            </div>

            {/* Coin Slot */}
            <div className="coin-slot-wrapper">
              <div className="flex gap-2 items-center">
                {/* Coin */}
                <div
                  onClick={handleCoinClick}
                  className={`sketch-coin select-none ${!coinInserted ? 'animate-bounce cursor-pointer' : 'opacity-40 cursor-not-allowed'}`}
                  title={language === 'id' ? 'Masukkan koin' : 'Insert coin'}
                >
                  T&K
                </div>
                {/* Slot */}
                <div
                  onClick={handleCoinClick}
                  className={`coin-slot ${!coinInserted ? 'cursor-pointer' : 'cursor-not-allowed'}`}
                ></div>
              </div>
              <span className="coin-label select-none">
                {coinInserted
                  ? (language === 'id' ? 'Koin Masuk' : 'Coin Active')
                  : (language === 'id' ? 'Masukkan Koin' : 'Insert Coin')}
              </span>
            </div>

            {/* Arcade Enter Button */}
            <button
              onClick={handleEnterClick}
              className="arcade-btn"
              title="Confirm / Enter"
            ></button>
          </div>
        </div>
      </div>

      {/* Floating System Language & Audio Toggles */}
      <div className="fixed bottom-3 right-3 sm:bottom-6 sm:right-6 z-[99] flex items-center gap-1 sm:gap-2 bg-white/95 p-1 sm:p-1.5 rounded-full shadow-lg border-2 border-zinc-900">
        <button
          onClick={() => onChangeLanguage('id')}
          className={`lang-btn ${language === 'id' ? 'active' : ''}`}
        >
          ID
        </button>
        <button
          onClick={() => onChangeLanguage('en')}
          className={`lang-btn ${language === 'en' ? 'active' : ''}`}
        >
          EN
        </button>
        <button
          onClick={onToggleMute}
          className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-800 transition-colors border border-zinc-400"
          title={muted ? 'Unmute' : 'Mute'}
        >
          {muted ? <VolumeX size={10} className="sm:w-3 sm:h-3" /> : <Volume2 size={10} className="sm:w-3 sm:h-3" />}
        </button>
      </div>
    </div>
  );
}
