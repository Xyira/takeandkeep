import React, { useState, useEffect } from 'react';
import { synth } from '../utils/sound';

const MESSAGES_ID = [
  'Mengembangkan film...',
  'Memperbaiki kontras...',
  'Menambahkan bingkai...',
  'Hampir selesai!',
];

const MESSAGES_EN = [
  'Developing film...',
  'Adjusting contrast...',
  'Adding frame...',
  'Almost done!',
];

export default function ProcessingScreen({ language, onComplete, printedStripData }) {
  const [progress, setProgress] = useState(0);
  const [msgIndex, setMsgIndex] = useState(0);

  const messages = language === 'id' ? MESSAGES_ID : MESSAGES_EN;

  useEffect(() => {
    synth.playPrint();

    const startTime = Date.now();
    const duration = 2800;

    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min(Math.floor((elapsed / duration) * 100), 100);
      setProgress(pct);
      setMsgIndex(Math.min(Math.floor((pct / 100) * messages.length), messages.length - 1));

      if (elapsed >= duration) {
        clearInterval(timer);
        setTimeout(onComplete, 300);
      }
    }, 50);

    return () => clearInterval(timer);
  }, [onComplete]);

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4 select-none text-zinc-900 w-full gap-4">
      {/* Filmstrip animation */}
      <div className="relative flex items-center justify-center">
        <div className="filmstrip-loader">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="film-frame"
              style={{ animationDelay: `${i * 0.15}s` }}
            >
              {printedStripData && i === 2 ? (
                <img src={printedStripData} className="w-full h-full object-cover grayscale opacity-80" alt="" />
              ) : null}
            </div>
          ))}
        </div>
        {/* Sprocket holes top/bottom */}
        <div className="sprocket-holes top"></div>
        <div className="sprocket-holes bottom"></div>
      </div>

      {/* Status text */}
      <div className="text-center">
        <h2 className="title-font text-sm font-black text-zinc-800 mb-1">
          {language === 'id' ? 'Mencetak Foto...' : 'Printing Photo...'}
        </h2>
        <p className="text-[9px] font-bold text-zinc-500 h-4 transition-all duration-300">
          {messages[msgIndex]}
        </p>
      </div>

      {/* Progress bar */}
      <div className="w-full max-w-[220px]">
        <div className="w-full h-2.5 bg-zinc-100 border-2 border-zinc-900 rounded-full overflow-hidden">
          <div
            className="h-full bg-zinc-900 rounded-full transition-all duration-75"
            style={{ width: `${progress}%` }}
          ></div>
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-[7px] font-black text-zinc-400 uppercase tracking-widest">
            {language === 'id' ? 'Memproses' : 'Processing'}
          </span>
          <span className="text-[7px] font-black text-zinc-400">{progress}%</span>
        </div>
      </div>
    </div>
  );
}
