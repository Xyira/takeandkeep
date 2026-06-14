import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Check if credentials exist and are not placeholders
const isValidCredentials = 
  supabaseUrl && 
  supabaseAnonKey && 
  supabaseUrl !== 'URL_PROYEK_ANDA' && 
  supabaseAnonKey !== 'ANON_KEY_ANDA' &&
  !supabaseUrl.includes('placeholder') &&
  !supabaseAnonKey.includes('placeholder');

export const supabase = isValidCredentials ? createClient(supabaseUrl, supabaseAnonKey) : null;
export const isOfflineMode = !supabase;

// Mock local storage keys
const MOCK_POSTS_KEY = 'take_keep_forum_posts';

// Initialize mock posts if empty
const getMockPosts = () => {
  const data = localStorage.getItem(MOCK_POSTS_KEY);
  if (!data) {
    const initialMock = [
      {
        id: 'mock-1',
        created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
        username: 'retrogamer',
        caption: 'Hasil photobooth sore ini! Keren banget filternya beneran kayak sketsa pulpen asli 🤩🕹️',
        image_url: 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?q=80&w=340&auto=format&fit=crop',
        likes: 12
      },
      {
        id: 'mock-2',
        created_at: new Date(Date.now() - 3600000 * 24).toISOString(),
        username: 'sketsa_lover',
        caption: 'Bilik foto retro terbaik! Pake frame love gemes banget jadinya ❤️ #takeandkeep',
        image_url: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?q=80&w=340&auto=format&fit=crop',
        likes: 8
      }
    ];
    localStorage.setItem(MOCK_POSTS_KEY, JSON.stringify(initialMock));
    return initialMock;
  }
  return JSON.parse(data);
};

const saveMockPosts = (posts) => {
  localStorage.setItem(MOCK_POSTS_KEY, JSON.stringify(posts));
};

// Helpers for converting Base64 to Blob (for Supabase Storage)
export const base64ToBlob = (base64, mimeType = 'image/png') => {
  const byteString = atob(base64.split(',')[1]);
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  return new Blob([ab], { type: mimeType });
};

/**
 * Fetch all posts, sorted by created_at DESC
 */
export async function getPosts() {
  if (isOfflineMode) {
    // Delay to simulate network request
    await new Promise(resolve => setTimeout(resolve, 500));
    const posts = getMockPosts();
    // Sort descending by created_at
    return posts.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  try {
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('Error fetching posts from Supabase:', err);
    throw err;
  }
}

/**
 * Create a new post. Uploads image to bucket 'strips' if online.
 * @param {string} username 
 * @param {string} caption 
 * @param {string} imageBase64 Data URL of the strip photo
 */
export async function createPost(username, caption, imageBase64) {
  const formattedUsername = username.trim().startsWith('@') 
    ? username.trim() 
    : `@${username.trim()}`;

  if (isOfflineMode) {
    await new Promise(resolve => setTimeout(resolve, 800));
    const posts = getMockPosts();
    const newPost = {
      id: `mock-${Date.now()}`,
      created_at: new Date().toISOString(),
      username: formattedUsername || '@anon',
      caption: caption || '',
      image_url: imageBase64, // local mock uses base64 string directly
      likes: 0
    };
    posts.unshift(newPost);
    saveMockPosts(posts);
    return newPost;
  }

  try {
    // 1. Upload image to Supabase Storage Bucket 'strips'
    const blob = base64ToBlob(imageBase64);
    const fileName = `strip-${Date.now()}-${Math.random().toString(36).substring(2, 9)}.png`;

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('strips')
      .upload(fileName, blob, {
        contentType: 'image/png',
        cacheControl: '3600',
        upsert: false
      });

    if (uploadError) throw uploadError;

    // 2. Get public URL of the uploaded image
    const { data: { publicUrl } } = supabase.storage
      .from('strips')
      .getPublicUrl(fileName);

    // 3. Insert metadata into 'posts' table
    const { data, error } = await supabase
      .from('posts')
      .insert([
        {
          username: formattedUsername || '@anon',
          caption: caption || '',
          image_url: publicUrl,
          likes: 0
        }
      ])
      .select();

    if (error) throw error;
    return data[0];
  } catch (err) {
    console.error('Error creating post in Supabase:', err);
    throw err;
  }
}

/**
 * Increments the likes counter for a post
 * @param {string} postId 
 */
export async function likePost(postId) {
  if (isOfflineMode) {
    const posts = getMockPosts();
    const postIndex = posts.findIndex(p => p.id === postId);
    if (postIndex > -1) {
      posts[postIndex].likes += 1;
      saveMockPosts(posts);
      return posts[postIndex];
    }
    throw new Error('Post not found in mock database');
  }

  try {
    // In Supabase, to safely increment without RPC we fetch current, then update,
    // or run an RPC if available. For simplicity and since likes are low-concurrency,
    // we fetch first, then update, or use direct SQL query. We will fetch first.
    const { data: currentPost, error: fetchError } = await supabase
      .from('posts')
      .select('likes')
      .eq('id', postId)
      .single();

    if (fetchError) throw fetchError;

    const newLikes = (currentPost?.likes || 0) + 1;

    const { data, error } = await supabase
      .from('posts')
      .update({ likes: newLikes })
      .eq('id', postId)
      .select();

    if (error) throw error;
    return data[0];
  } catch (err) {
    console.error('Error liking post in Supabase:', err);
    throw err;
  }
}
