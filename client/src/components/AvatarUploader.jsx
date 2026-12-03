import React, { useState } from 'react';
import { Camera } from 'lucide-react';
import axios from 'axios';
import { SERVER_URL } from '../config';

const FALLBACK_AVATAR =
  import.meta.env.VITE_DEFAULT_AVATAR_URL ||
  `${import.meta.env.VITE_SUPABASE_URL || ''}/storage/v1/object/public/${
    import.meta.env.VITE_SUPABASE_BUCKET || 'uno-avatars'
  }/default_avatar.png`;

export default function AvatarUploader({ userId, currentAvatarUrl, onAvatarUpdated }) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(currentAvatarUrl);

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setPreview(URL.createObjectURL(file));
    setUploading(true);

    const formData = new FormData();
    formData.append('avatar', file);
    formData.append('userId', userId);

    try {
      const res = await axios.post(`${SERVER_URL}/api/upload/avatar`, formData);
      if (res.data?.avatarUrl) {
        onAvatarUpdated(res.data.avatarUrl);
      }
    } catch (err) {
      console.error('Avatar upload failed:', err);
      const reason = err.response?.data?.message || err.message;
      alert(`Avatar upload failed: ${reason}`);
      setPreview(currentAvatarUrl);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col items-center space-y-3">
      <div className="relative group w-24 h-24">
        <img
          src={preview || FALLBACK_AVATAR}
          alt="Avatar"
          className="w-24 h-24 rounded-full object-cover border-4 border-indigo-500/50 shadow-xl"
        />
        <label className="absolute inset-0 rounded-full bg-black/60 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
          <Camera className="w-6 h-6 text-white mb-1" />
          <span className="text-[10px] font-bold text-white uppercase">Upload</span>
          <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
        </label>
      </div>
      {uploading && (
        <p className="text-xs text-indigo-400 font-bold animate-pulse">
          Uploading to Supabase Storage...
        </p>
      )}
    </div>
  );
}