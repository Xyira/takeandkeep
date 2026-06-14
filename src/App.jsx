import React, { useState, useEffect } from 'react';

import { db } from './db';
import { synth } from './utils/sound';

// Components
import CabinetLayout from './components/CabinetLayout';
import LandingScreen from './components/LandingScreen';
import FrameSelectionScreen from './components/FrameSelectionScreen';
import CameraScreen from './components/CameraScreen';
import EditorScreen from './components/EditorScreen';
import ProcessingScreen from './components/ProcessingScreen';
import ResultScreen from './components/ResultScreen';
import GalleryScreen from './components/GalleryScreen';
import { fetchCustomFrames } from './frames';


// Helper to load image async
const loadImage = (src) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous'; // prevent tainted canvas
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
};

// Shape drawings for canvas clipping
const drawHeartPath = (ctx, x, y, width, height) => {
  const topY = y + height * 0.3;
  ctx.moveTo(x + width / 2, y + height * 0.85);
  ctx.bezierCurveTo(x + width * 0.1, y + height * 0.6, x, y + height * 0.45, x, topY);
  ctx.bezierCurveTo(x, y + height * 0.1, x + width * 0.25, y, x + width / 2, y + height * 0.2);
  ctx.bezierCurveTo(x + width * 0.75, y, x + width, y + height * 0.1, x + width, topY);
  ctx.bezierCurveTo(x + width, y + height * 0.45, x + width * 0.9, y + height * 0.6, x + width / 2, y + height * 0.85);
  ctx.closePath();
};

const drawStarPath = (ctx, cx, cy, spikes, outerRadius, innerRadius) => {
  let rot = (Math.PI / 2) * 3;
  let x = cx;
  let y = cy;
  let step = Math.PI / spikes;

  ctx.moveTo(cx, cy - outerRadius);
  for (let i = 0; i < spikes; i++) {
    x = cx + Math.cos(rot) * outerRadius;
    y = cy + Math.sin(rot) * outerRadius;
    ctx.lineTo(x, y);
    rot += step;

    x = cx + Math.cos(rot) * innerRadius;
    y = cy + Math.sin(rot) * innerRadius;
    ctx.lineTo(x, y);
    rot += step;
  }
  ctx.lineTo(cx, cy - outerRadius);
  ctx.closePath();
};

const drawDoodlePath = (ctx, x, y, width, height) => {
  ctx.moveTo(x + 2, y + 3);
  ctx.lineTo(x + width - 3, y + 2);
  ctx.lineTo(x + width - 2, y + height - 3);
  ctx.lineTo(x + 3, y + height - 2);
  ctx.closePath();
};


export default function App() {
  // Global States
  const [language, setLanguage] = useState('id'); // 'id' or 'en'
  const [screen, setScreen] = useState('landing'); // 'landing', 'frames', 'camera', 'editor', 'processing', 'result', 'gallery'
  const [curtainsOpen, setCurtainsOpen] = useState(false);
  const [coinInserted, setCoinInserted] = useState(false);
  const [muted, setMuted] = useState(false);

  // Editor / Frame States
  const [selectedFrameId, setSelectedFrameId] = useState('classic-square');
  const [filter, setFilter] = useState('bw');
  const [capturedPhotos, setCapturedPhotos] = useState([]);
  const [frameColor, setFrameColor] = useState('#ffffff');
  const [customText, setCustomText] = useState('');
  const [showDate, setShowDate] = useState(false);
  const [dateFormat, setDateFormat] = useState('dot'); // 'dot', 'slash', 'text'
  const [dateColor, setDateColor] = useState('dark'); // 'dark' or 'white'
  const [showBranding, setShowBranding] = useState(true);
  const [brandingColor, setBrandingColor] = useState('dark'); // 'dark' or 'white'
  const [brandingLang, setBrandingLang] = useState('en'); // 'en', 'zh', 'ja', 'ko'
  
  // Custom frames dari Supabase Storage (di-load saat app mount)
  const [developerFrames, setDeveloperFrames] = useState([]);

  useEffect(() => {
    fetchCustomFrames().then(frames => setDeveloperFrames(frames));
  }, []);
  
  // Printing Output States
  const [isPrinting, setIsPrinting] = useState(false);
  const [printedStripData, setPrintedStripData] = useState(null);

  // Sync Audio mute state
  useEffect(() => {
    synth.muted = muted;
  }, [muted]);

  const handleToggleMute = () => {
    setMuted(prev => !prev);
  };

  const handleInsertCoin = () => {
    setCoinInserted(true);
    // Show toast or trigger auto start if curtains open
    if (curtainsOpen && screen === 'landing') {
      setTimeout(() => {
        synth.playClick();
        setScreen('frames');
      }, 600);
    }
  };

  const handlePressEnter = () => {
    // If curtains are closed, open them
    if (!curtainsOpen) {
      synth.playChime();
      setCurtainsOpen(true);
      return;
    }

    // Navigation overrides based on screen and coin insertion
    if (screen === 'landing') {
      if (!coinInserted) {
        handleInsertCoin();
      } else {
        setScreen('frames');
      }
    } else if (screen === 'frames') {
      synth.playClick();
      setScreen('camera');
    } else if (screen === 'camera') {
      if (capturedPhotos.length >= 4) {
        synth.playClick();
        setScreen('editor');
      }
    } else if (screen === 'editor') {
      handlePrint();
    } else if (screen === 'result') {
      handleRestart();
    }
  };

  const handleStartSession = () => {
    synth.playClick();
    if (!coinInserted) {
      setCoinInserted(true);
    }
    setScreen('frames');
  };

  // Base reference layout — slot positions di skala ini (400x1250)
  const BASE_CANVAS_W = 400;
  const BASE_CANVAS_H = 1250;
  const BASE_SLOTS = [
    { x: 30, y: 30,  w: 340, h: 255 },
    { x: 30, y: 295, w: 340, h: 255 },
    { x: 30, y: 560, w: 340, h: 255 },
    { x: 30, y: 825, w: 340, h: 255 },
  ];
  const FOOTER_Y_OFFSET = 60; // jarak teks footer dari bawah canvas

  // Convert custom HTML frame to high-res PNG and save to database
  const handlePrint = async () => {
    try {
      // ── 0. Determine canvas size ────────────────────────────────────────
      // Built-in frames → pakai base size (400x1250)
      // Custom frame    → pakai dimensi PNG asli (atau override dari config)
      const activeCustomFrame = developerFrames.find(f => f.id === selectedFrameId);
      let canvasW = BASE_CANVAS_W;
      let canvasH = BASE_CANVAS_H;
      let frameImg = null;

      if (activeCustomFrame?.imageUrl) {
        frameImg = await loadImage(activeCustomFrame.imageUrl);
        // Priority: config override > PNG natural dimensions
        canvasW = activeCustomFrame.canvasWidth || frameImg.width;
        canvasH = activeCustomFrame.canvasHeight || frameImg.height;
      }

      // ── 1. Compute slot positions ───────────────────────────────────────
      // Custom slots dari config (koordinat di skala canvas target) ATAU auto-scale dari base
      const slots = activeCustomFrame?.slots
        ? activeCustomFrame.slots
        : BASE_SLOTS.map(s => ({
            x: s.x * (canvasW / BASE_CANVAS_W),
            y: s.y * (canvasH / BASE_CANVAS_H),
            w: s.w * (canvasW / BASE_CANVAS_W),
            h: s.h * (canvasH / BASE_CANVAS_H),
          }));

      // ── 2. Create canvas ─────────────────────────────────────────────────
      const canvas = document.createElement('canvas');
      canvas.width = canvasW;
      canvas.height = canvasH;
      const ctx = canvas.getContext('2d');

      // Draw background
      ctx.fillStyle = frameColor;
      ctx.fillRect(0, 0, canvasW, canvasH);

      // ── 3. Load and draw photos into slots ───────────────────────────────
      const loadedImages = await Promise.all(capturedPhotos.map(src => loadImage(src)));

      for (let i = 0; i < loadedImages.length && i < slots.length; i++) {
        const img = loadedImages[i];
        const { x: slotX, y: slotY, w: slotW, h: slotH } = slots[i];

        ctx.save();

        // Apply Filter
        const FILTER_CSS_MAP = {
          bw: 'grayscale(100%)',
          color: 'none',
          sepia: 'sepia(80%)',
          warm: 'sepia(30%) saturate(140%) brightness(105%)',
          cool: 'saturate(80%) hue-rotate(20deg) brightness(105%)',
          vintage: 'sepia(50%) contrast(85%) brightness(90%) saturate(80%)',
          fade: 'contrast(80%) brightness(115%) saturate(70%)',
        };
        const appliedFilter = FILTER_CSS_MAP[filter] || 'none';
        if (appliedFilter !== 'none') {
          ctx.filter = appliedFilter;
        }

        // Clip path based on shape (skip for custom frames — frame overlay handles it)
        ctx.beginPath();
        if (!activeCustomFrame) {
          // Built-in frames: apply shape clipping
          if (selectedFrameId === 'retro-circle') {
            ctx.arc(slotX + slotW / 2, slotY + slotH / 2, slotH / 2 - 5, 0, Math.PI * 2);
            ctx.clip();
          } else if (selectedFrameId === 'lovely-heart') {
            drawHeartPath(ctx, slotX, slotY, slotW, slotH);
            ctx.clip();
          } else if (selectedFrameId === 'starry-sky') {
            drawStarPath(ctx, slotX + slotW / 2, slotY + slotH / 2, 5, slotH / 2 - 2, slotH / 4);
            ctx.clip();
          } else if (selectedFrameId === 'doodle-polaroid') {
            drawDoodlePath(ctx, slotX, slotY, slotW, slotH);
            ctx.clip();
          } else {
            ctx.rect(slotX, slotY, slotW, slotH);
            ctx.clip();
          }
        } else {
          // Custom frame: rectangular clip (frame overlay handles the shape)
          ctx.rect(slotX, slotY, slotW, slotH);
          ctx.clip();
        }

        // Fit image inside slot (object-fit: cover)
        const imgRatio = img.width / img.height;
        const slotRatio = slotW / slotH;
        let sX = 0, sY = 0, sW = img.width, sH = img.height;
        if (imgRatio > slotRatio) {
          sW = img.height * slotRatio;
          sX = (img.width - sW) / 2;
        } else {
          sH = img.width / slotRatio;
          sY = (img.height - sH) / 2;
        }
        ctx.drawImage(img, sX, sY, sW, sH, slotX, slotY, slotW, slotH);
        ctx.restore();

        // Draw stroke borders around slot (skip for custom frames — overlay handles it)
        if (!activeCustomFrame) {
          ctx.strokeStyle = '#18181b';
          ctx.lineWidth = 3;
          if (selectedFrameId === 'classic-square' || selectedFrameId === 'doodle-polaroid') {
            ctx.strokeRect(slotX, slotY, slotW, slotH);
          } else if (selectedFrameId === 'retro-circle') {
            ctx.beginPath();
            ctx.arc(slotX + slotW / 2, slotY + slotH / 2, slotH / 2 - 5, 0, Math.PI * 2);
            ctx.stroke();
          } else if (selectedFrameId === 'lovely-heart') {
            ctx.beginPath();
            drawHeartPath(ctx, slotX, slotY, slotW, slotH);
            ctx.stroke();
          } else if (selectedFrameId === 'starry-sky') {
            ctx.beginPath();
            drawStarPath(ctx, slotX + slotW / 2, slotY + slotH / 2, 5, slotH / 2 - 2, slotH / 4);
            ctx.stroke();
          }
        }
      }

      // ── 4. Draw custom frame PNG overlay (Photomatics style) ─────────────
      if (frameImg) {
        ctx.drawImage(frameImg, 0, 0, canvasW, canvasH);
      }

      // ── 5. Draw footer text banner ───────────────────────────────────────
      const formatTodayDate = () => {
        const d = new Date();
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const year = d.getFullYear();
        if (dateFormat === 'slash') return `${day}/${month}/${year}`;
        if (dateFormat === 'text') {
          const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
          return `${months[d.getMonth()]} ${d.getDate()}, ${year}`;
        }
        return `${day}.${month}.${year}`;
      };

      if (showBranding || showDate) {
        const footerY = canvasH - FOOTER_Y_OFFSET * (canvasH / BASE_CANVAS_H);
        const fontSize = Math.round(22 * (canvasW / BASE_CANVAS_W));
        const BRANDING_TEXTS = {
          en: 'TAKE & KEEP STUDIO',
          zh: '拍照留念工作室',
          ja: '思い出撮影スタジオ',
          ko: '추억 촬영 스튜디오',
        };
        const bannerText = showDate ? formatTodayDate() : (BRANDING_TEXTS[brandingLang] || BRANDING_TEXTS.en);
        const brandingTextColor = brandingColor === 'white' ? '#fafaf9' : '#18181b';
        ctx.fillStyle = showDate ? (dateColor === 'white' ? '#fafaf9' : '#18181b') : brandingTextColor;
        ctx.font = `bold ${fontSize}px 'Architects Daughter', cursive`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(bannerText, canvasW / 2, footerY);
      }

      // ── 6. Generate final image ──────────────────────────────────────────
      const dataUrl = canvas.toDataURL('image/png');
      setPrintedStripData(dataUrl);

      // Save to IndexedDB database
      await db.printed_strips.add({
        imageData: dataUrl,
        createdAt: Date.now(),
        filter: filter,
        customText: showDate ? formatTodayDate() : 'TAKE & KEEP STUDIO',
        showBranding: showBranding
      });

      // Proceed to printing progress animation
      setIsPrinting(true);
      setScreen('processing');
    } catch (err) {
      console.error(err);
      alert(language === 'id' ? 'Gagal mencetak foto.' : 'Failed to print photo.');
    }
  };

  const handleRestart = () => {
    setCapturedPhotos([]);
    setPrintedStripData(null);
    setIsPrinting(false);
    setCoinInserted(false);
    setCustomText('');
    setShowDate(false);
    setDateFormat('dot');
    setDateColor('dark');
    setShowBranding(true);
    setBrandingColor('dark');
    setBrandingLang('en');
    setFrameColor('#ffffff');
    setScreen('landing');
  };

  // Render Inner Monitor Screens
  const renderScreen = () => {
    switch (screen) {
      case 'landing':
        return (
          <LandingScreen
            language={language}
            onStart={handleStartSession}
            onViewGallery={() => {
              synth.playClick();
              setScreen('gallery');
            }}
          />
        );
      case 'frames':
        return (
          <FrameSelectionScreen
            language={language}
            filter={filter}
            onSetFilter={setFilter}
            selectedFrameId={selectedFrameId}
            onSelectFrame={setSelectedFrameId}
            onConfirmSelection={() => setScreen('camera')}
            onBack={() => setScreen('landing')}
            developerFrames={developerFrames}
          />
        );
      case 'camera':
        return (
          <CameraScreen
            language={language}
            filter={filter}
            capturedPhotos={capturedPhotos}
            onSetCapturedPhotos={setCapturedPhotos}
            onComplete={() => setScreen('editor')}
            onBack={() => setScreen('frames')}
          />
        );
      case 'editor':
        return (
          <EditorScreen
            language={language}
            capturedPhotos={capturedPhotos}
            selectedFrameId={selectedFrameId}
            filter={filter}
            onSetFilter={setFilter}
            frameColor={frameColor}
            onSetFrameColor={setFrameColor}
            customText={customText}
            onSetCustomText={setCustomText}
            showDate={showDate}
            onSetShowDate={setShowDate}
            dateFormat={dateFormat}
            onSetDateFormat={setDateFormat}
            dateColor={dateColor}
            onSetDateColor={setDateColor}
            showBranding={showBranding}
            onSetShowBranding={setShowBranding}
            brandingColor={brandingColor}
            onSetBrandingColor={setBrandingColor}
            brandingLang={brandingLang}
            onSetBrandingLang={setBrandingLang}
            onPrint={handlePrint}
            onBack={() => setScreen('camera')}
            developerFrames={developerFrames}
          />
        );
      case 'processing':
        return (
          <ProcessingScreen
            language={language}
            printedStripData={printedStripData}
            onComplete={() => {
              setIsPrinting(false);
              setScreen('result');
            }}
          />
        );
      case 'result':
        return (
          <ResultScreen
            language={language}
            printedStripData={printedStripData}
            customText={customText}
            onRestart={handleRestart}
          />
        );
      case 'gallery':
        return (
          <GalleryScreen
            language={language}
            onBack={() => setScreen('landing')}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen text-gray-800 relative flex flex-col justify-center items-center">
      {/* Background doodles */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden select-none opacity-20">
        <span className="floating-icon text-5xl" style={{ top: '15%', left: '10%', animationDelay: '0s' }}>★</span>
        <span className="floating-icon text-4xl" style={{ top: '60%', left: '8%', animationDelay: '2s' }}>♥</span>
        <span className="floating-icon text-3xl" style={{ top: '30%', right: '12%', animationDelay: '1s' }}>✦</span>
        <span className="floating-icon text-5xl" style={{ top: '75%', right: '9%', animationDelay: '3s' }}>☺</span>
      </div>

      <CabinetLayout
        curtainsOpen={curtainsOpen}
        onToggleCurtains={setCurtainsOpen}
        coinInserted={coinInserted}
        onInsertCoin={handleInsertCoin}
        onPressEnter={handlePressEnter}
        muted={muted}
        onToggleMute={handleToggleMute}
        language={language}
        onChangeLanguage={setLanguage}
        isPrinting={isPrinting}
        printedStripData={printedStripData}
      >
        {renderScreen()}
      </CabinetLayout>

      {/* Instructions Board */}
      {screen === 'frames' && (
        <div className="w-full max-w-4xl px-4 mt-6 select-none fade-in-screen">
          <div className="text-center mb-4">
            <h4 className="title-font text-[10px] font-black text-zinc-500 uppercase tracking-widest">
              {language === 'id' ? 'Tata Cara & Petunjuk Bilik' : 'Instruction Board'}
            </h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Step 1 */}
            <div className="bg-white border-3 border-zinc-900 p-4 rounded-2xl shadow-sm sketch-border flex flex-col items-center text-center">
              <div className="w-8 h-8 rounded-full border-3 border-zinc-900 flex items-center justify-center font-black text-xs mb-2 bg-zinc-100">
                1
              </div>
              <p className="text-[8.5px] font-extrabold text-zinc-700 leading-relaxed">
                {language === 'id' 
                  ? 'Gunakan tombol panah kiri < dan kanan > pada monitor untuk memilih model potongan frame.' 
                  : 'Use the left < and right > arrow buttons inside the monitor to choose a frame style.'}
              </p>
            </div>

            {/* Step 2 */}
            <div className="bg-white border-3 border-zinc-900 p-4 rounded-2xl shadow-sm sketch-border flex flex-col items-center text-center">
              <div className="w-8 h-8 rounded-full border-3 border-zinc-900 flex items-center justify-center font-black text-xs mb-2 bg-zinc-100">
                2
              </div>
              <p className="text-[8.5px] font-extrabold text-zinc-700 leading-relaxed">
                {language === 'id' 
                  ? 'Geser tombol toggle bulat untuk memilih efek Hitam Putih (b&w) atau Berwarna (color).' 
                  : 'Toggle the switch inside the monitor to choose Black & White (b&w) or Color filters.'}
              </p>
            </div>

            {/* Step 3 */}
            <div className="bg-white border-3 border-zinc-900 p-4 rounded-2xl shadow-sm sketch-border flex flex-col items-center text-center">
              <div className="w-8 h-8 rounded-full border-3 border-zinc-900 flex items-center justify-center font-black text-xs mb-2 bg-zinc-100">
                3
              </div>
              <p className="text-[8.5px] font-extrabold text-zinc-700 leading-relaxed">
                {language === 'id' 
                  ? 'Masukkan Koin di kanan bawah (jika belum), lalu tekan tombol bulat ENTER pada panel fisik bilik foto untuk masuk ke sesi foto!' 
                  : 'Insert a coin on the bottom right (if not active), then press the round physical ENTER button on the cabinet panel to continue!'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
