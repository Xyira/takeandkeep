import React, { useState, useEffect, useRef } from 'react';
import { Heart, Send, ArrowLeft, AlertTriangle, RefreshCw, Smile, Image as ImageIcon } from 'lucide-react';
import { getPosts, createPost, likePost, isOfflineMode } from '../db/supabase';
import { synth } from '../utils/sound';

export default function ForumScreen({
  language,
  onBack,
  sharedStripData,
  onClearSharedData
}) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Form States
  const [username, setUsername] = useState(() => localStorage.getItem('take_keep_username') || '');
  const [caption, setCaption] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [likedPosts, setLikedPosts] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('take_keep_liked_posts') || '[]');
    } catch {
      return [];
    }
  });

  const feedEndRef = useRef(null);

  // Load posts on mount
  const loadFeed = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError(null);
    try {
      const data = await getPosts();
      setPosts(data);
    } catch (err) {
      console.error(err);
      setError(language === 'id' ? 'Gagal memuat linimasa.' : 'Failed to load timeline.');
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    loadFeed();
  }, []);

  // Save liked posts to local storage when state changes
  useEffect(() => {
    localStorage.setItem('take_keep_liked_posts', JSON.stringify(likedPosts));
  }, [likedPosts]);

  // Handle post submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim()) {
      alert(language === 'id' ? 'Nama samaran (username) tidak boleh kosong!' : 'Username cannot be empty!');
      return;
    }
    if (!sharedStripData) {
      alert(language === 'id' ? 'Tidak ada foto strip untuk dibagikan. Silakan ambil foto terlebih dahulu!' : 'No photo strip to share. Please take a photo first!');
      return;
    }

    synth.playClick();
    setSubmitting(true);
    try {
      // Save username to localstorage for convenience
      localStorage.setItem('take_keep_username', username.trim());
      
      await createPost(username, caption, sharedStripData);
      
      // Clear inputs and shared image data on success
      setCaption('');
      if (onClearSharedData) onClearSharedData();
      
      // Play a success sound
      synth.playChime();
      
      // Reload feed
      await loadFeed(false);
    } catch (err) {
      console.error(err);
      alert(language === 'id' ? 'Gagal mengirim postingan. Coba lagi.' : 'Failed to submit post. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle liking a post
  const handleLike = async (postId) => {
    if (likedPosts.includes(postId)) {
      // Prevent double liking
      return;
    }
    
    synth.playChime(); // Play high-pitched chime for like!
    
    // Optimistic update
    setPosts(prevPosts => 
      prevPosts.map(post => 
        post.id === postId ? { ...post, likes: post.likes + 1 } : post
      )
    );
    setLikedPosts(prev => [...prev, postId]);

    try {
      await likePost(postId);
    } catch (err) {
      console.error('Failed to save like on server:', err);
      // Rollback optimistic update on failure
      setPosts(prevPosts => 
        prevPosts.map(post => 
          post.id === postId ? { ...post, likes: Math.max(0, post.likes - 1) } : post
        )
      );
      setLikedPosts(prev => prev.filter(id => id !== postId));
    }
  };

  // Generate a random hand-drawn B&W style emoji avatar based on username string
  const getAvatarEmoji = (uname) => {
    const emojis = ['☺', '☻', 'ヅ', 'ツ', 'シ', '☻', '웃', '유', '★', '♥', '♦', '♣', '♠', '☀', '☁', '⚡', '☃', '☕', '♨', '⚓', '⚔', '⚙'];
    let hash = 0;
    for (let i = 0; i < uname.length; i++) {
      hash = uname.charCodeAt(i) + ((hash << 5) - hash);
    }
    return emojis[Math.abs(hash) % emojis.length];
  };

  return (
    <div className="flex-1 flex flex-col h-full text-zinc-900 select-none max-h-full overflow-hidden">
      {/* Header Forum */}
      <div className="flex items-center justify-between border-b-2 border-zinc-950 p-2 bg-zinc-50 shrink-0">
        <button
          onClick={() => {
            synth.playClick();
            onBack();
          }}
          className="p-1 hover:bg-zinc-200 rounded-lg transition-colors border border-zinc-400 border-dashed"
          title={language === 'id' ? 'Kembali' : 'Back'}
        >
          <ArrowLeft size={16} />
        </button>
        
        <div className="text-center">
          <h2 className="title-font text-xs font-black tracking-wide uppercase">
            {language === 'id' ? '💬 LINIMASA BERSAMA (X-Feed)' : '💬 COMMUNITY TIMELINE'}
          </h2>
          <p className="text-[6.5px] font-bold text-zinc-400 uppercase tracking-widest">
            {language === 'id' ? 'Bilik Foto Virtual' : 'Virtual Photobooth'}
          </p>
        </div>

        <button
          onClick={() => {
            synth.playClick();
            loadFeed(true);
          }}
          className="p-1 hover:bg-zinc-200 rounded-lg transition-colors border border-zinc-400 border-dashed"
          title={language === 'id' ? 'Segarkan' : 'Refresh'}
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Offline Mode Alert banner */}
      {isOfflineMode && (
        <div className="bg-zinc-100 border-b-2 border-zinc-950 px-2 py-1 text-[7.5px] font-black text-zinc-600 flex items-center gap-1.5 shrink-0 select-none animate-pulse">
          <AlertTriangle size={11} className="text-zinc-500 shrink-0" />
          <span>
            {language === 'id'
              ? 'MODE OFFLINE: Menggunakan penyimpanan lokal browser (LocalStorage).'
              : 'OFFLINE MODE: Using browser local storage (LocalStorage).'}
          </span>
        </div>
      )}

      {/* Main Container: Scrollable Feed */}
      <div className="flex-1 overflow-y-auto p-2 space-y-3 bg-zinc-50 flex flex-col">
        {/* SHARE SECTION (Form) - Only shows if user has a strip to share */}
        {sharedStripData && (
          <div className="bg-white border-2 border-zinc-950 p-2.5 rounded-xl sketch-border shrink-0 shadow-sm animate-fade-in mb-1">
            <h3 className="text-[9px] font-black text-zinc-800 mb-1.5 uppercase tracking-wider flex items-center gap-1">
              <ImageIcon size={12} />
              {language === 'id' ? 'Bagikan Strip Foto Baru Anda!' : 'Share Your New Photo Strip!'}
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-2">
              <div className="flex gap-2">
                {/* Micro Thumbnail of current strip */}
                <div className="w-12 h-20 border border-zinc-950 rounded-lg p-0.5 bg-zinc-100 overflow-hidden shrink-0 flex items-center justify-center">
                  <img src={sharedStripData} alt="Shared strip preview" className="h-full object-contain" />
                </div>

                {/* Form fields */}
                <div className="flex-1 flex flex-col gap-1.5 min-w-0">
                  <input
                    type="text"
                    placeholder={language === 'id' ? 'Nama samaran (cth: @pongo)' : 'Pseudo name (e.g. @pongo)'}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    maxLength={15}
                    required
                    className="w-full text-[8.5px] font-bold border border-zinc-950 p-1 rounded bg-zinc-50 focus:outline-none focus:ring-1 focus:ring-zinc-900"
                  />
                  
                  <textarea
                    placeholder={language === 'id' ? 'Tulis takarir (caption)...' : 'Write a caption...'}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    maxLength={100}
                    className="w-full text-[8.5px] font-bold border border-zinc-950 p-1 rounded bg-zinc-50 focus:outline-none focus:ring-1 focus:ring-zinc-900 resize-none h-10"
                  />
                </div>
              </div>

              <div className="flex justify-between items-center gap-2 pt-1 border-t border-dashed border-zinc-300">
                <button
                  type="button"
                  onClick={() => {
                    synth.playClick();
                    if (onClearSharedData) onClearSharedData();
                  }}
                  className="text-[7.5px] font-bold text-zinc-500 hover:text-zinc-800 underline"
                >
                  {language === 'id' ? 'Batal Berbagi' : 'Cancel Share'}
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="sketch-btn sketch-btn-dark py-1 px-3 text-[8.5px] rounded-lg flex items-center gap-1 font-black"
                >
                  {submitting ? (
                    <>
                      <RefreshCw size={10} className="animate-spin" />
                      <span>{language === 'id' ? 'Mengirim...' : 'Posting...'}</span>
                    </>
                  ) : (
                    <>
                      <Send size={10} />
                      <span>{language === 'id' ? 'Bagikan' : 'Post'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* FEED LIST */}
        {loading ? (
          // Shimmer/skeleton loader B&W style
          <div className="space-y-3 flex-1 flex flex-col">
            {[1, 2].map(i => (
              <div key={i} className="bg-white border-2 border-zinc-950 p-2.5 rounded-xl sketch-border animate-pulse flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-zinc-200"></div>
                  <div className="flex-1 space-y-1">
                    <div className="w-16 h-2.5 bg-zinc-200 rounded"></div>
                    <div className="w-10 h-1.5 bg-zinc-100 rounded"></div>
                  </div>
                </div>
                <div className="w-full h-3 bg-zinc-100 rounded"></div>
                <div className="w-20 h-32 bg-zinc-200 mx-auto rounded-lg"></div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="flex-1 flex flex-col items-center justify-center p-4 text-center">
            <AlertTriangle size={24} className="text-zinc-400 mb-1.5" />
            <p className="text-[9px] font-bold text-zinc-500">{error}</p>
            <button
              onClick={() => loadFeed(true)}
              className="mt-2 text-[8px] font-black underline text-zinc-800"
            >
              {language === 'id' ? 'Coba Lagi' : 'Try Again'}
            </button>
          </div>
        ) : posts.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-4 text-center my-auto">
            <Smile size={24} className="text-zinc-400 mb-1.5" />
            <p className="text-[9px] font-bold text-zinc-500">
              {language === 'id' ? 'Belum ada postingan.' : 'No posts yet.'}
            </p>
            <p className="text-[7.5px] text-zinc-400 max-w-[180px] mt-1">
              {language === 'id' 
                ? 'Jadilah yang pertama mengambil foto dan bagikan di sini!' 
                : 'Be the first to take a photo and share it here!'}
            </p>
            <button
              onClick={() => {
                synth.playClick();
                onBack();
              }}
              className="sketch-btn py-1 px-3 mt-3 text-[8.5px] rounded-lg"
            >
              {language === 'id' ? '📸 AMBIL FOTO SEKARANG' : '📸 TAKE A PHOTO NOW'}
            </button>
          </div>
        ) : (
          <div className="space-y-3 shrink-0">
            {posts.map((post) => {
              const hasLiked = likedPosts.includes(post.id);
              const formattedDate = new Date(post.created_at).toLocaleDateString(
                language === 'id' ? 'id-ID' : 'en-US',
                { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' }
              );

              return (
                <div
                  key={post.id}
                  className="bg-white border-2 border-zinc-950 p-2.5 rounded-xl sketch-border shadow-sm flex flex-col gap-2 relative transition-transform hover:scale-[1.01]"
                >
                  {/* Post Header */}
                  <div className="flex items-center gap-2 justify-between">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {/* Avatar */}
                      <div className="w-6 h-6 rounded-full border border-zinc-950 flex items-center justify-center font-black text-[11px] bg-zinc-100 shrink-0">
                        {getAvatarEmoji(post.username)}
                      </div>
                      {/* Name and time */}
                      <div className="flex flex-col min-w-0">
                        <span className="text-[8px] font-black text-zinc-800 truncate leading-tight">
                          {post.username}
                        </span>
                        <span className="text-[6px] text-zinc-400 font-bold uppercase tracking-wider leading-none">
                          {formattedDate}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Caption */}
                  {post.caption && (
                    <p className="text-[8px] font-bold text-zinc-700 leading-relaxed break-words whitespace-pre-wrap px-0.5">
                      {post.caption}
                    </p>
                  )}

                  {/* Shared Image Frame */}
                  <div className="border border-zinc-950 p-1.5 rounded-lg bg-zinc-100/50 max-w-[120px] mx-auto shadow-inner select-none hover:rotate-1 transition-transform">
                    <img
                      src={post.image_url}
                      alt={`Strip by ${post.username}`}
                      className="max-h-[170px] w-auto mx-auto object-contain bg-white rounded shadow-sm border border-zinc-300"
                      onError={(e) => {
                        // fallback broken image
                        e.target.onerror = null;
                        e.target.src = 'https://images.unsplash.com/photo-1594322436404-5a0526db4d13?q=80&w=240&auto=format&fit=crop';
                      }}
                    />
                  </div>

                  {/* Post Footer/Actions */}
                  <div className="flex items-center justify-between border-t border-dashed border-zinc-200 pt-1.5">
                    <button
                      onClick={() => handleLike(post.id)}
                      className={`flex items-center gap-1 py-0.5 px-2.5 rounded text-[8px] font-black transition-colors ${
                        hasLiked 
                          ? 'text-red-500 bg-red-50' 
                          : 'text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100'
                      }`}
                    >
                      <Heart 
                        size={10} 
                        className={`transition-transform duration-200 ${
                          hasLiked ? 'fill-current scale-110' : 'scale-100'
                        }`} 
                      />
                      <span>{post.likes}</span>
                    </button>
                    
                    <span className="text-[6px] text-zinc-400 font-bold tracking-widest uppercase">
                      #takeandkeep
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <div ref={feedEndRef} />
      </div>
    </div>
  );
}
