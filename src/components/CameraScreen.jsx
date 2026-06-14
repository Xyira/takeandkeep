import React, { useState, useEffect, useRef } from 'react';
import { Camera, Upload, RotateCcw, ArrowRight } from 'lucide-react';
import { synth } from '../utils/sound';

export default function CameraScreen({
  filter,
  onComplete,
  onBack,
  language,
  capturedPhotos,
  onSetCapturedPhotos
}) {
  const [mode, setMode] = useState('camera'); // 'camera' or 'upload'
  const [cameraActive, setCameraActive] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const [flash, setFlash] = useState(false);
  const [shooting, setShooting] = useState(false);

  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const maxShots = 4;

  useEffect(() => {
    if (mode === 'camera') {
      initCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [mode]);

  const initCamera = async () => {
    try {
      if (streamRef.current) stopCamera();
      
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          width: { ideal: 1280 }, 
          height: { ideal: 720 },
          facingMode: 'user'
        },
        audio: false
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setCameraActive(true);
      }
    } catch (err) {
      console.error(err);
      alert(language === 'id' ? 'Kamera tidak dapat diakses.' : 'Camera access failed.');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const switchMode = (newMode) => {
    synth.playClick();
    setMode(newMode);
    if (newMode === 'upload') {
      stopCamera();
    } else {
      initCamera();
    }
  };

  const handleUpload = (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    const urls = [];
    const readPromises = files.slice(0, maxShots - capturedPhotos.length).map(file => {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          resolve(event.target.result);
        };
        reader.readAsDataURL(file);
      });
    });

    Promise.all(readPromises).then(newUrls => {
      const updated = [...capturedPhotos, ...newUrls].slice(0, maxShots);
      onSetCapturedPhotos(updated);
      synth.playSuccess();
    });
  };

  const startPhotoSession = () => {
    synth.playClick();
    setShooting(true);
    takeOneShot(0, []);
  };

  const takeOneShot = (shotIndex, currentCaptured) => {
    if (shotIndex >= maxShots) {
      setShooting(false);
      synth.playSuccess();
      return;
    }

    let count = 3;
    setCountdown(count);

    const timer = setInterval(() => {
      count--;
      setCountdown(count);
      
      if (count === 0) {
        clearInterval(timer);
        setCountdown(null);
        
        // Trigger Flash and Audio
        setFlash(true);
        synth.playShutter();
        setTimeout(() => setFlash(false), 100);

        // Capture Canvas Image
        const photo = captureFromVideo();
        const nextCaptured = [...currentCaptured, photo];
        onSetCapturedPhotos(nextCaptured);

        // Proceed to next shot
        setTimeout(() => {
          takeOneShot(shotIndex + 1, nextCaptured);
        }, 1000);
      }
    }, 1000);
  };

  const captureFromVideo = () => {
    if (!videoRef.current) return '';
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 450;
    const ctx = canvas.getContext('2d');

    const videoWidth = video.videoWidth || 640;
    const videoHeight = video.videoHeight || 480;
    const videoAspect = videoWidth / videoHeight;
    const targetAspect = 600 / 450;

    let sX, sY, sW, sH;
    if (videoAspect > targetAspect) {
      sH = videoHeight;
      sW = videoHeight * targetAspect;
      sX = (videoWidth - sW) / 2;
      sY = 0;
    } else {
      sW = videoWidth;
      sH = videoWidth / targetAspect;
      sX = 0;
      sY = (videoHeight - sH) / 2;
    }

    // Mirror image for realistic photobooth look
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, sX, sY, sW, sH, 0, 0, canvas.width, canvas.height);

    return canvas.toDataURL('image/png');
  };

  const resetShots = () => {
    synth.playClick();
    onSetCapturedPhotos([]);
  };

  return (
    <div className="flex-1 flex flex-col justify-between h-full p-2 select-none text-zinc-900">
      {/* Header */}
      <div className="flex justify-between items-center mb-1">
        <button
          onClick={() => {
            synth.playClick();
            stopCamera();
            onBack();
          }}
          className="w-7 h-7 flex items-center justify-center bg-white border border-zinc-900 rounded-full text-zinc-900 hover:bg-zinc-100 transition-colors"
        >
          &lt;
        </button>
        <div className="text-center">
          <h2 className="title-font font-black text-xs text-zinc-900">
            {language === 'id' ? 'Sesi Foto' : 'Photo Session'} ({capturedPhotos.length}/{maxShots})
          </h2>
          <p className="text-[7px] text-zinc-700 font-bold uppercase tracking-widest">
            {language === 'id' ? 'Tunjukkan gaya terbaikmu!' : 'Show us your best pose!'}
          </p>
        </div>
        <div className="w-7"></div>
      </div>

      {/* Main View Area */}
      <div className="flex gap-2.5 items-center justify-center flex-1 min-h-[140px] overflow-hidden my-auto">
        
        {/* Camera/Upload Box */}
        <div className="relative w-[58%] aspect-[4/3] bg-zinc-100 border-2 border-zinc-900 rounded-xl overflow-hidden shadow-sm flex flex-col">
          {/* LED / Header */}
          <div className="bg-white border-b border-zinc-950 px-2 py-1 flex justify-between items-center text-[7px] font-bold">
            <span className="uppercase text-zinc-400">lens view</span>
            <div className="flex gap-1">
              <button
                onClick={() => switchMode('camera')}
                className={`px-1.5 py-0.5 border rounded-sm transition-all ${mode === 'camera' ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-900 border-zinc-300'}`}
              >
                Cam
              </button>
              <button
                onClick={() => switchMode('upload')}
                className={`px-1.5 py-0.5 border rounded-sm transition-all ${mode === 'upload' ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-900 border-zinc-300'}`}
              >
                Upload
              </button>
            </div>
          </div>

          {/* Video or Upload Content */}
          <div className="relative flex-1 bg-zinc-100 flex items-center justify-center overflow-hidden">
            {mode === 'camera' ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover transform scale-x-[-1] ${filter === 'bw' ? 'grayscale' : ''}`}
                  style={{ aspectRatio: '4/3' }}
                ></video>

                {/* Opening Cam Prompt */}
                {!cameraActive && (
                  <div className="absolute inset-0 bg-white flex flex-col items-center justify-center p-3 text-center">
                    <span className="text-xl mb-2 animate-bounce">🎥</span>
                    <button
                      onClick={initCamera}
                      className="sketch-btn px-4 py-1.5 rounded-lg text-[8px]"
                    >
                      {language === 'id' ? 'Aktifkan Kamera' : 'Activate Camera'}
                    </button>
                  </div>
                )}

                {/* Countdown Overlay */}
                {countdown !== null && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/20 backdrop-blur-[1px] text-zinc-900 text-6xl font-black drop-shadow-md select-none animate-ping">
                    {countdown}
                  </div>
                )}

                {/* Flash Overlay */}
                <div
                  className={`absolute inset-0 bg-white transition-opacity duration-75 pointer-events-none z-50 ${flash ? 'opacity-100' : 'opacity-0'}`}
                ></div>
              </>
            ) : (
              // Upload mode
              <div
                onClick={() => document.getElementById('file-picker').click()}
                className="w-full h-full p-4 flex flex-col items-center justify-center border-2 border-dashed border-zinc-400 hover:border-zinc-900 cursor-pointer bg-stone-50 transition-colors text-center"
              >
                <span className="text-2xl mb-1 text-zinc-400">📤</span>
                <p className="font-bold text-[9px] text-zinc-700">
                  {language === 'id' ? 'Klik untuk Upload' : 'Click to Upload'}
                </p>
                <p className="text-[7px] text-zinc-400">
                  {language === 'id' ? 'Upload foto pilihanmu' : 'Upload custom photos'}
                </p>
                <input
                  type="file"
                  id="file-picker"
                  accept="image/*"
                  multiple
                  onChange={handleUpload}
                  className="hidden"
                />
              </div>
            )}
          </div>
        </div>

        {/* Sidebar thumbnails */}
        <div className="bg-white p-2 rounded-xl border-2 border-zinc-900 flex-1 flex flex-col justify-center h-full max-h-[145px] shadow-sm">
          <p className="font-black text-[7px] text-zinc-500 text-center uppercase mb-1 tracking-widest">
            {language === 'id' ? 'Hasil Jepretan' : 'Captured'}
          </p>
          <div className="grid grid-cols-2 gap-1 overflow-y-auto max-h-[110px] p-0.5 justify-items-center">
            {Array.from({ length: maxShots }).map((_, idx) => (
              <div
                key={idx}
                className="w-10 h-7 border border-zinc-900 bg-zinc-100 flex items-center justify-center text-zinc-400 text-[8px] font-black overflow-hidden"
              >
                {capturedPhotos[idx] ? (
                  <img
                    src={capturedPhotos[idx]}
                    className={`w-full h-full object-cover ${filter === 'bw' ? 'grayscale' : ''}`}
                    alt={`Thumb ${idx + 1}`}
                  />
                ) : (
                  idx + 1
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Action Controls */}
      <div className="mt-1.5 text-center">
        {capturedPhotos.length < maxShots ? (
          <button
            onClick={startPhotoSession}
            disabled={shooting || (mode === 'camera' && !cameraActive)}
            className="sketch-btn sketch-btn-dark px-8 py-1.5 rounded-xl text-[10px] disabled:opacity-40"
          >
            {shooting 
              ? (language === 'id' ? 'Sedang Memotret...' : 'Capturing...') 
              : (language === 'id' ? 'Mulai Foto' : 'Start Photo')}
          </button>
        ) : (
          <div className="flex gap-2 justify-center">
            <button
              onClick={resetShots}
              className="sketch-btn px-4 py-1.5 rounded-xl text-[9px] flex items-center gap-1"
            >
              <RotateCcw size={10} /> {language === 'id' ? 'Ulang Sesi' : 'Retake'}
            </button>
            <button
              onClick={() => {
                synth.playClick();
                stopCamera();
                onComplete();
              }}
              className="sketch-btn sketch-btn-dark px-6 py-1.5 rounded-xl text-[9px] flex items-center gap-1"
            >
              {language === 'id' ? 'Masuk Editor' : 'Open Editor'} <ArrowRight size={10} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
