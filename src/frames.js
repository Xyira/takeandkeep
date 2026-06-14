// ─────────────────────────────────────────────────────────────────────────────
// FRAME CONFIG — satu-satunya file yang perlu kamu edit sebagai developer
//
// Ada 2 cara menambah frame:
//
// [CARA 1] BUILT-IN FRAME (shape-based, tanpa gambar)
//   → Tambah object baru di array BUILTIN_FRAMES di bawah
//   → Gunakan properti `clipPath` untuk bentuk foto (CSS clip-path)
//   → Jika bentuk persegi biasa, isi clipPath: 'none'
//
// [CARA 2] CUSTOM FRAME (gambar PNG overlay dari Supabase Storage)
//   → Upload file PNG frame ke Supabase Storage bucket bernama "frames"
//     (PNG harus transparan di bagian foto, berisi dekorasi di sekelilingnya)
//   → Update file frames.json di Supabase Storage bucket "frames"
//     dengan menambahkan nama file PNG-nya ke array
//   → Format: ["frame1.png", "frame2.png", ...]
//   → Frame baru otomatis muncul di app tanpa rebuild APK!
//
// ─────────────────────────────────────────────────────────────────────────────


// ─── CARA 1: Built-in Frames ─────────────────────────────────────────────────
export const BUILTIN_FRAMES = [
  {
    id: 'classic-square',
    name: 'Classic Square',
    subText: '4 Shots - Rectangular',
    clipPath: 'none',
    isCustomFrame: false,
  },
  {
    id: 'lovely-heart',
    name: 'Lovely Heart',
    subText: '4 Shots - Heart Shape',
    clipPath: 'polygon(50% 20%, 60% 10%, 75% 0%, 90% 5%, 100% 20%, 100% 45%, 85% 65%, 50% 95%, 15% 65%, 0% 45%, 0% 20%, 10% 5%, 25% 0%, 40% 10%)',
    isCustomFrame: false,
  },
  {
    id: 'retro-circle',
    name: 'Retro Circle',
    subText: '4 Shots - Circular',
    clipPath: 'circle(50% at 50% 50%)',
    isCustomFrame: false,
  },
  {
    id: 'starry-sky',
    name: 'Starry Sky',
    subText: '4 Shots - Star Shape',
    clipPath: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)',
    isCustomFrame: false,
  },
  {
    id: 'doodle-polaroid',
    name: 'Doodle Box',
    subText: '4 Shots - Hand Drawn',
    clipPath: 'polygon(2% 3%, 97% 2%, 98% 97%, 3% 98%)',
    isCustomFrame: false,
  },

  // ↓ TAMBAH BUILT-IN FRAME BARU DI SINI ↓
  // Contoh:
  // {
  //   id: 'rounded-corners',
  //   name: 'Soft Rounded',
  //   subText: '4 Shots - Rounded',
  //   clipPath: 'inset(0% round 20px)',
  //   isCustomFrame: false,
  // },
];


// ─── CARA 2: Custom Frame dari Supabase Storage ───────────────────────────────
// Tambahkan nama file PNG yang sudah diupload ke bucket "frames" di Supabase
//
// Optional config per frame:
//   canvasWidth  → lebar canvas output (default: auto dari lebar PNG asli)
//   canvasHeight → tinggi canvas output (default: auto dari tinggi PNG asli)
//   slots        → array posisi foto custom [{x, y, w, h}, ...] (default: auto-scale dari 400x1250)
//
// Contoh dengan custom slots:
//   { fileName: 'my-frame.png', canvasWidth: 800, canvasHeight: 2500, slots: [{x:60,y:100,w:680,h:480}, ...] }
//
// Cukup tulis fileName saja kalau mau full auto (Photomatics style):
//   'dadan-frame.png'
//
const CUSTOM_FRAME_KEYS = [
  'camera-frame.png',
  '2026-frame.png',
  'bluesky-frame.png',
  'flower-frame.png',
  'galaxy-frame.png',
  'tintik-frame.png',
  'youngwild-frame.png',
];


/**
 * Normalise entry: boleh string (fileName saja) atau object dengan config.
 */
const normaliseEntry = (entry) => {
  if (typeof entry === 'string') return { fileName: entry };
  return entry;
};

/**
 * Build frame objects from an array of entries (strings or config objects).
 */
const buildFramesFromEntries = (entries) => {
  return entries.map((entry) => {
    const { fileName, canvasWidth, canvasHeight, slots } = normaliseEntry(entry);
    const nameWithoutExt = fileName.replace(/\.[^.]+$/, '');
    return {
      id: `custom-${nameWithoutExt}`,
      name: nameWithoutExt
        .replace(/[-_]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase()),
      subText: 'Special Frame',
      clipPath: 'none',
      isCustomFrame: true,
      imageUrl: null, // Will be set below
      canvasWidth,
      canvasHeight,
      slots,
      _fileName: fileName,
    };
  });
};

/**
 * Fetch semua custom frame.
 *
 * Flow:
 *   1. Coba ambil `frames.json` dari Supabase Storage bucket "frames"
 *      → File ini berisi array frame terbaru (bisa di-update tanpa rebuild APK)
 *   2. Kalau gagal / offline → fallback ke CUSTOM_FRAME_KEYS (hardcoded)
 *
 * Format frames.json di Supabase:
 *   [
 *     "camera-frame.png",
 *     "2026-frame.png",
 *     { "fileName": "special-frame.png", "canvasWidth": 800, "canvasHeight": 2500, "slots": [...] }
 *   ]
 */
export async function fetchCustomFrames() {
  // Lazy import supabase supaya tidak crash saat module load
  const { supabase } = await import('./db/supabase');
  if (!supabase) {
    // Offline mode — pakai hardcoded list + dummy URL
    const frames = buildFramesFromEntries(CUSTOM_FRAME_KEYS);
    return frames;
  }

  // ── Step 1: Try fetch dynamic frame list from Supabase ──
  let entries = null;
  try {
    const { data, error } = await supabase.storage
      .from('frames')
      .download('frames.json');

    if (!error && data) {
      const text = await data.text();
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed) && parsed.length > 0) {
        entries = parsed;
        console.log(`[frames] Loaded ${entries.length} frames from Supabase frames.json`);
      }
    }
  } catch (err) {
    console.warn('[frames] Could not fetch frames.json from Supabase, using hardcoded fallback:', err.message);
  }

  // ── Step 2: Fallback to hardcoded list ──
  if (!entries) {
    entries = CUSTOM_FRAME_KEYS;
    console.log(`[frames] Using ${entries.length} hardcoded frames`);
  }

  // ── Step 3: Build frame objects with public URLs ──
  const frames = entries.map((entry) => {
    const { fileName, canvasWidth, canvasHeight, slots } = normaliseEntry(entry);
    const { data } = supabase.storage.from('frames').getPublicUrl(fileName);
    const nameWithoutExt = fileName.replace(/\.[^.]+$/, '');
    return {
      id: `custom-${nameWithoutExt}`,
      name: nameWithoutExt
        .replace(/[-_]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase()),
      subText: 'Special Frame',
      clipPath: 'none',
      isCustomFrame: true,
      imageUrl: data.publicUrl,
      canvasWidth,
      canvasHeight,
      slots,
    };
  });

  return frames;
}
