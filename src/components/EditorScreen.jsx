import React, { useState, useEffect } from 'react';
import { Palette, Filter, Type, Printer, ChevronLeft } from 'lucide-react';
import { synth } from '../utils/sound';

const FRAME_COLORS = [
  { hex: '#ffffff', name: 'White' },
  { hex: '#f4f4f5', name: 'Light Grey' },
  { hex: '#e4e4e7', name: 'Medium Grey' },
  { hex: '#d4d4d8', name: 'Dark Grey' },
  { hex: '#18181b', name: 'Charcoal' },
  { hex: '#fafaf9', name: 'Paper' },
  { hex: '#fdfaf2', name: 'Cream' },
  { hex: '#f0fdf4', name: 'Eco' },
  { hex: '#f0f9ff', name: 'Ice' },
  { hex: '#f5f3ff', name: 'Lavender' },
  { hex: '#fff1f2', name: 'Rose' },
  { hex: '#fef9c3', name: 'Yellow' },
];

const FILTERS = [
  { id: 'bw', label: 'B&W', css: 'grayscale(100%)' },
  { id: 'color', label: 'Color', css: 'none' },
  { id: 'sepia', label: 'Sepia', css: 'sepia(80%)' },
  { id: 'warm', label: 'Warm', css: 'sepia(30%) saturate(140%) brightness(105%)' },
  { id: 'cool', label: 'Cool', css: 'saturate(80%) hue-rotate(20deg) brightness(105%)' },
  { id: 'vintage', label: 'Vintage', css: 'sepia(50%) contrast(85%) brightness(90%) saturate(80%)' },
  { id: 'fade', label: 'Fade', css: 'contrast(80%) brightness(115%) saturate(70%)' },
];

const TABS = ['color', 'filter', 'text'];

export default function EditorScreen({
  capturedPhotos,
  selectedFrameId,
  filter,
  onSetFilter,
  frameColor,
  onSetFrameColor,
  customText,
  onSetCustomText,
  showDate,
  onSetShowDate,
  dateFormat,
  onSetDateFormat,
  dateColor,
  onSetDateColor,
  showBranding,
  onSetShowBranding,
  brandingColor,
  onSetBrandingColor,
  brandingLang,
  onSetBrandingLang,
  onPrint,
  onBack,
  language,
  developerFrames = []
}) {
  const [activeTab, setActiveTab] = useState('color');

  const formatTodayDate = (fmt) => {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    if (fmt === 'slash') return `${day}/${month}/${year}`;
    if (fmt === 'text') {
      const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
      return `${months[d.getMonth()]} ${d.getDate()}, ${year}`;
    }
    return `${day}.${month}.${year}`;
  };

  const BRANDING_TEXTS = {
    en: 'TAKE & KEEP',
    zh: '拍照留念',
    ja: '思い出を撮る',
    ko: '추억을 찍다',
  };
  const BRANDING_LANGS = [
    { id: 'en', label: 'EN', preview: 'TAKE & KEEP' },
    { id: 'zh', label: '中', preview: '拍照留念' },
    { id: 'ja', label: '日', preview: '思い出を撮る' },
    { id: 'ko', label: '한', preview: '추억을 찍다' },
  ];

  const isCustomFrame = developerFrames.some(f => f.id === selectedFrameId);
  const customFrameData = developerFrames.find(f => f.id === selectedFrameId);
  const activeFilterCss = FILTERS.find(f => f.id === filter)?.css || 'none';

  // Track actual frame PNG dimensions for accurate preview
  const [frameImgDims, setFrameImgDims] = useState(null);
  useEffect(() => {
    if (!isCustomFrame || !customFrameData?.imageUrl) {
      setFrameImgDims(null);
      return;
    }
    // Priority: config override > actual PNG dimensions
    if (customFrameData.canvasWidth && customFrameData.canvasHeight) {
      setFrameImgDims({ w: customFrameData.canvasWidth, h: customFrameData.canvasHeight });
    } else {
      const img = new Image();
      img.onload = () => setFrameImgDims({ w: img.naturalWidth, h: img.naturalHeight });
      img.onerror = () => setFrameImgDims(null);
      img.src = customFrameData.imageUrl;
    }
  }, [isCustomFrame, customFrameData?.imageUrl, customFrameData?.canvasWidth, customFrameData?.canvasHeight]);

  // Effective canvas dimensions for preview (custom frame atau base 400x1250)
  const effW = frameImgDims?.w || 400;
  const effH = frameImgDims?.h || 1250;

  // Slot positions: use custom slots from config, or auto-scale from base 400x1250
  const BASE_SLOTS = [
    { x: 30, y: 30, w: 340, h: 255 },
    { x: 30, y: 295, w: 340, h: 255 },
    { x: 30, y: 560, w: 340, h: 255 },
    { x: 30, y: 825, w: 340, h: 255 },
  ];
  const previewSlots = customFrameData?.slots
    ? customFrameData.slots
    : BASE_SLOTS.map(s => ({
        x: s.x * (effW / 400),
        y: s.y * (effH / 1250),
        w: s.w * (effW / 400),
        h: s.h * (effH / 1250),
      }));

  const activeClipPath = (() => {
    if (isCustomFrame) return 'none';
    switch (selectedFrameId) {
      case 'lovely-heart':
        return 'polygon(50% 20%, 60% 10%, 75% 0%, 90% 5%, 100% 20%, 100% 45%, 85% 65%, 50% 95%, 15% 65%, 0% 45%, 0% 20%, 10% 5%, 25% 0%, 40% 10%)';
      case 'retro-circle':
        return 'circle(50% at 50% 50%)';
      case 'starry-sky':
        return 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)';
      case 'doodle-polaroid':
        return 'polygon(2% 3%, 97% 2%, 98% 97%, 3% 98%)';
      default:
        return 'none';
    }
  })();

  const isDarkFrame = frameColor === '#18181b';

  const handlePrintClick = () => { synth.playClick(); onPrint(); };
  const handleFilterClick = (id) => { synth.playClick(); onSetFilter(id); };
  const handleColorClick = (hex) => { synth.playClick(); onSetFrameColor(hex); };

  const tabLabel = {
    color: language === 'id' ? '🎨 Warna' : '🎨 Color',
    filter: language === 'id' ? '✨ Filter' : '✨ Filter',
    text: language === 'id' ? '✏️ Teks' : '✏️ Text',
  };

  return (
    <div className="flex-1 flex flex-col h-full select-none text-zinc-900 overflow-hidden">

      {/* ─── Header ─── */}
      <div className="flex justify-between items-center px-3 pt-2 pb-1 shrink-0">
        <button
          onClick={() => { synth.playClick(); onBack(); }}
          className="w-7 h-7 flex items-center justify-center bg-white border border-zinc-900 rounded-full text-zinc-900 hover:bg-zinc-100 transition-colors"
        >
          <ChevronLeft size={14} />
        </button>
        <div className="text-center">
          <h2 className="title-font text-xs font-black text-zinc-900">
            🎨 {language === 'id' ? 'Kustomisasi Frame' : 'Customize Frame'}
          </h2>
          <p className="text-[7px] text-zinc-400 italic">*HD resolution (300 dpi)</p>
        </div>
        <div className="w-7" />
      </div>

      {/* ─── Main area: Preview + Panel ─── */}
      <div className="flex flex-1 gap-2 px-3 pb-2 overflow-hidden min-h-0">

        {/* Left: Photo Strip Preview */}
        <div className="flex flex-col items-center justify-center bg-zinc-50 border-2 border-zinc-900 rounded-xl overflow-hidden w-[110px] shrink-0 shadow-inner">
          <div
            id="frameExportContainer"
            style={{
              width: '96px',
              aspectRatio: `${effW} / ${effH}`,
              backgroundColor: isCustomFrame ? '#f4f4f5' : frameColor,
              border: '2px solid #18181b',
              boxShadow: '3px 3px 0px #18181b',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            {/* Photo slots — positioned absolutely to match effective canvas layout */}
            {previewSlots.map((slot, index) => (
              <div
                key={index}
                style={{
                  position: 'absolute',
                  left: `${(slot.x / effW) * 100}%`,
                  top: `${(slot.y / effH) * 100}%`,
                  width: `${(slot.w / effW) * 100}%`,
                  height: `${(slot.h / effH) * 100}%`,
                  overflow: 'hidden',
                  zIndex: 1,
                }}
              >
                {capturedPhotos[index] ? (
                  <img
                    src={capturedPhotos[index]}
                    className="w-full h-full object-cover"
                    style={{ filter: activeFilterCss }}
                    alt={`Slot ${index + 1}`}
                  />
                ) : (
                  <div className="w-full h-full bg-zinc-200" />
                )}
              </div>
            ))}

            {/* Custom frame image overlay (Photomatics style) */}
            {isCustomFrame && customFrameData && (
              <img
                src={customFrameData.imageUrl || customFrameData.imageData}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill', zIndex: 2, pointerEvents: 'none' }}
                alt="custom frame"
              />
            )}

            {/* Footer text */}
            {(showBranding || showDate) && (
              <p
                style={{
                  position: 'absolute',
                  bottom: '2%',
                  left: 0,
                  right: 0,
                  textAlign: 'center',
                  fontSize: '5px',
                  fontWeight: 900,
                  letterSpacing: '0.15em',
                  color: showDate
                    ? (dateColor === 'white' ? '#ffffff' : '#18181b')
                    : (brandingColor === 'white' ? '#ffffff' : '#18181b'),
                  zIndex: 3,
                }}
              >
                {showDate
                  ? formatTodayDate(dateFormat)
                  : (BRANDING_TEXTS[brandingLang] || BRANDING_TEXTS.en)}
              </p>
            )}
          </div>
        </div>

        {/* Right: Customization Panel */}
        <div className="flex-1 flex flex-col bg-white border-2 border-zinc-900 rounded-xl overflow-hidden shadow-sm min-w-0">

          {/* Tab Bar */}
          <div className="flex border-b-2 border-zinc-900 shrink-0">
            {TABS.map(tab => (
              <button
                key={tab}
                onClick={() => { synth.playClick(); setActiveTab(tab); }}
                className={`flex-1 py-1.5 text-[8px] font-extrabold uppercase tracking-wide transition-colors
                  ${activeTab === tab
                    ? 'bg-zinc-900 text-white'
                    : 'bg-white text-zinc-500 hover:bg-zinc-50'}`}
              >
                {tabLabel[tab]}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto p-2.5">

            {/* ── Tab: Color ── */}
            {activeTab === 'color' && (
              <div>
                {isCustomFrame ? (
                  <div className="bg-zinc-50 border border-dashed border-zinc-300 rounded-lg p-3 text-center mt-2">
                    <p className="text-[8px] font-bold text-zinc-400 leading-relaxed">
                      ✨ {language === 'id'
                        ? 'Frame spesial aktif.\nWarna frame tidak tersedia.'
                        : 'Special frame active.\nFrame color unavailable.'}
                    </p>
                  </div>
                ) : (
                  <>
                    <p className="text-[8px] font-bold text-zinc-500 mb-2 flex items-center gap-1">
                      <Palette size={9} />
                      {language === 'id' ? 'Warna Frame' : 'Frame Color'}
                    </p>
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 sm:gap-2">
                      {FRAME_COLORS.map((col, idx) => (
                        <div
                          key={idx}
                          onClick={() => handleColorClick(col.hex)}
                          title={col.name}
                          className="w-7 h-7 rounded-full border border-zinc-900 cursor-pointer hover:scale-110 transition-transform"
                          style={{
                            backgroundColor: col.hex,
                            boxShadow: frameColor === col.hex
                              ? '0 0 0 2.5px #18181b, 2px 2px 0 #18181b'
                              : '1px 1px 0px #18181b',
                          }}
                        />
                      ))}
                    </div>
                    <p className="text-[7px] text-zinc-400 mt-2 text-center">
                      {language === 'id' ? 'Dipilih: ' : 'Selected: '}
                      <span className="font-bold">
                        {FRAME_COLORS.find(c => c.hex === frameColor)?.name || frameColor}
                      </span>
                    </p>
                  </>
                )}
              </div>
            )}

            {/* ── Tab: Filter ── */}
            {activeTab === 'filter' && (
              <div>
                <p className="text-[8px] font-bold text-zinc-500 mb-2 flex items-center gap-1">
                  <Filter size={9} />
                  {language === 'id' ? 'Efek Filter' : 'Filter Effect'}
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {FILTERS.map(f => (
                    <button
                      key={f.id}
                      onClick={() => handleFilterClick(f.id)}
                      className={`py-2 rounded-lg border-2 text-[9px] font-extrabold cursor-pointer transition-all
                        ${filter === f.id
                          ? 'bg-zinc-900 text-white border-zinc-900 shadow-inner'
                          : 'bg-white text-zinc-700 border-zinc-300 hover:border-zinc-600'}`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ── Tab: Text ── */}
            {activeTab === 'text' && (
              <div>
                {/* Branding Toggle */}
                <div className="flex items-center justify-between mb-3 bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2">
                  <span className="text-[8px] font-bold text-zinc-600">
                    {language === 'id' ? 'Teks Branding' : 'Branding Text'}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className={`text-[8px] font-black transition-colors ${!showBranding ? 'text-zinc-900' : 'text-zinc-400'}`}>
                      OFF
                    </span>
                    <div
                      onClick={() => { synth.playClick(); onSetShowBranding(!showBranding); }}
                      className={`w-10 h-5 border-2 border-zinc-900 rounded-full relative cursor-pointer transition-colors ${showBranding ? 'bg-zinc-900' : 'bg-white'}`}
                    >
                      <div
                        className={`w-3.5 h-3.5 border-2 border-zinc-900 rounded-full absolute top-[1px] transition-all duration-200 ${showBranding ? 'left-[21px] bg-white' : 'left-[1px] bg-zinc-900'}`}
                      />
                    </div>
                    <span className={`text-[8px] font-black transition-colors ${showBranding ? 'text-zinc-900' : 'text-zinc-400'}`}>
                      ON
                    </span>
                  </div>
                </div>

                {showBranding && !showDate && (
                  <>
                    {/* Branding Color */}
                    <div className="mb-3">
                      <p className="text-[8px] font-bold text-zinc-500 mb-1.5">
                        {language === 'id' ? 'Warna Teks' : 'Text Color'}
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => { synth.playClick(); onSetBrandingColor('dark'); }}
                          className={`flex-1 py-1.5 rounded-lg border-2 text-[9px] font-black flex items-center justify-center gap-1.5 transition-all ${brandingColor === 'dark' ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-700 border-zinc-300 hover:border-zinc-600'}`}
                        >
                          <span className="w-3 h-3 rounded-full bg-zinc-900 border border-zinc-400" />
                          {language === 'id' ? 'Hitam' : 'Black'}
                        </button>
                        <button
                          onClick={() => { synth.playClick(); onSetBrandingColor('white'); }}
                          className={`flex-1 py-1.5 rounded-lg border-2 text-[9px] font-black flex items-center justify-center gap-1.5 transition-all ${brandingColor === 'white' ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-700 border-zinc-300 hover:border-zinc-600'}`}
                        >
                          <span className="w-3 h-3 rounded-full bg-white border border-zinc-400" />
                          {language === 'id' ? 'Putih' : 'White'}
                        </button>
                      </div>
                    </div>

                    {/* Branding Language */}
                    <div className="mb-3">
                      <p className="text-[8px] font-bold text-zinc-500 mb-1.5">
                        {language === 'id' ? 'Bahasa' : 'Language'}
                      </p>
                      <div className="grid grid-cols-4 gap-1.5">
                        {BRANDING_LANGS.map(lang => (
                          <button
                            key={lang.id}
                            onClick={() => { synth.playClick(); onSetBrandingLang(lang.id); }}
                            className={`py-1.5 rounded-lg border-2 text-[9px] font-black transition-all ${brandingLang === lang.id ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-700 border-zinc-300 hover:border-zinc-600'}`}
                          >
                            {lang.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Preview */}
                    <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-2 text-center">
                      <p
                        className="title-font text-[9px] font-black tracking-widest"
                        style={{ color: brandingColor === 'white' ? '#18181b' : '#18181b' }}
                      >
                        {BRANDING_TEXTS[brandingLang] || BRANDING_TEXTS.en}
                      </p>
                      <p className="text-[6px] text-zinc-400 mt-0.5">
                        {language === 'id' ? '↑ preview branding' : '↑ branding preview'}
                      </p>
                    </div>
                  </>
                )}

                {/* Date Toggle + Format */}
                <div className={`${showBranding ? 'mt-3 pt-3 border-t border-zinc-200' : ''}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[8px] font-bold text-zinc-500 flex items-center gap-1">
                      <Type size={9} />
                      {language === 'id' ? 'Tambah Tanggal' : 'Add Date'}
                    </span>
                    <div
                      onClick={() => { synth.playClick(); onSetShowDate(!showDate); }}
                      className={`w-10 h-5 border-2 border-zinc-900 rounded-full relative cursor-pointer transition-colors ${showDate ? 'bg-zinc-900' : 'bg-white'}`}
                    >
                      <div
                        className={`w-3.5 h-3.5 border-2 border-zinc-900 rounded-full absolute top-[1px] transition-all duration-200 ${showDate ? 'left-[21px] bg-white' : 'left-[1px] bg-zinc-900'}`}
                      />
                    </div>
                  </div>

                  {showDate && (
                    <>
                      {/* Date Color */}
                      <p className="text-[8px] font-bold text-zinc-500 mb-1.5">
                        {language === 'id' ? 'Warna Teks' : 'Text Color'}
                      </p>
                      <div className="flex gap-2 mb-3">
                        <button
                          onClick={() => { synth.playClick(); onSetDateColor('dark'); }}
                          className={`flex-1 py-1.5 rounded-lg border-2 text-[9px] font-black flex items-center justify-center gap-1.5 transition-all ${dateColor === 'dark' ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-700 border-zinc-300 hover:border-zinc-600'}`}
                        >
                          <span className="w-3 h-3 rounded-full bg-zinc-900 border border-zinc-400" />
                          {language === 'id' ? 'Hitam' : 'Black'}
                        </button>
                        <button
                          onClick={() => { synth.playClick(); onSetDateColor('white'); }}
                          className={`flex-1 py-1.5 rounded-lg border-2 text-[9px] font-black flex items-center justify-center gap-1.5 transition-all ${dateColor === 'white' ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-700 border-zinc-300 hover:border-zinc-600'}`}
                        >
                          <span className="w-3 h-3 rounded-full bg-white border border-zinc-400" />
                          {language === 'id' ? 'Putih' : 'White'}
                        </button>
                      </div>

                      <p className="text-[8px] font-bold text-zinc-500 mb-1.5">
                        {language === 'id' ? 'Format Tanggal' : 'Date Format'}
                      </p>
                      <div className="grid grid-cols-3 gap-1.5 mb-2">
                        <button
                          onClick={() => { synth.playClick(); onSetDateFormat('dot'); }}
                          className={`py-1.5 rounded-lg border-2 text-[8px] font-black transition-all ${dateFormat === 'dot' ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-700 border-zinc-300 hover:border-zinc-600'}`}
                        >
                          10.06.2026
                        </button>
                        <button
                          onClick={() => { synth.playClick(); onSetDateFormat('slash'); }}
                          className={`py-1.5 rounded-lg border-2 text-[8px] font-black transition-all ${dateFormat === 'slash' ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-700 border-zinc-300 hover:border-zinc-600'}`}
                        >
                          10/06/2026
                        </button>
                        <button
                          onClick={() => { synth.playClick(); onSetDateFormat('text'); }}
                          className={`py-1.5 rounded-lg border-2 text-[7px] font-black transition-all ${dateFormat === 'text' ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-700 border-zinc-300 hover:border-zinc-600'}`}
                        >
                          June 10, 2026
                        </button>
                      </div>

                      <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-2 text-center">
                        <p className="title-font text-[8px] font-black tracking-widest text-zinc-600">
                          {formatTodayDate(dateFormat)}
                        </p>
                        <p className="text-[6px] text-zinc-400 mt-0.5">
                          {language === 'id' ? '↑ tanggal hari ini' : '↑ today\'s date'}
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── Print Button ─── */}
      <div className="px-3 pb-3 shrink-0">
        <button
          onClick={handlePrintClick}
          className="sketch-btn sketch-btn-dark w-full py-2.5 rounded-xl text-[11px] font-black flex items-center justify-center gap-2"
        >
          <Printer size={13} />
          {language === 'id' ? 'Cetak Foto' : 'Print Photo'}
        </button>
      </div>
    </div>
  );
}
