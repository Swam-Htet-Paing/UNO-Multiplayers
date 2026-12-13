import React, { useState } from 'react';
import { Camera } from 'lucide-react'; // Import Camera icon for upload overlay
import { uploadAvatar } from '../services/api';

const FALLBACK_AVATAR = // Default avatar URL when user has no custom avatar
  import.meta.env.VITE_DEFAULT_AVATAR_URL || // Prefer explicit default avatar env var if set
  `${import.meta.env.VITE_SUPABASE_URL || ''}/storage/v1/object/public/${ // Build public Supabase Storage URL
    import.meta.env.VITE_SUPABASE_BUCKET || 'uno-avatars' // Use configured bucket or default to uno-avatars
  }/default_avatar.png`; // Default avatar filename inside bucket

export default function AvatarUploader({ userId, currentAvatarUrl, onAvatarUpdated }) { // Avatar upload UI component
  const [uploading, setUploading] = useState(false); // Track whether upload request is in progress
  const [preview, setPreview] = useState(null); // Track displayed image preview URL

  const handleFileChange = async (e) => { // Handle file selection from hidden file input
    const file = e.target.files[0]; // Grab first selected file
    if (!file) return; // Exit early if no file was chosen

    const localPreview = URL.createObjectURL(file);
    setPreview(localPreview); // Show immediate local object URL preview
    setUploading(true); // Enter uploading state

    try {
      const result = await uploadAvatar(userId, file);
      if (!result.avatarUrl) throw new Error('The server did not return an avatar URL.');
      setPreview(result.avatarUrl);
      onAvatarUpdated(result.avatarUrl);
    } catch (err) { // Handle network or server errors
      console.error('Avatar upload failed:', err); // Log error details for debugging
      const reason = err.response?.data?.message || err.message; // Extract readable failure message
      alert(`Avatar upload failed: ${reason}`); // Alert user that upload failed
      setPreview(currentAvatarUrl); // Revert preview back to previous avatar URL
    } finally { // Always run cleanup after request finishes
      URL.revokeObjectURL(localPreview);
      e.target.value = '';
      setUploading(false); // Reset uploading indicator
    }
  };

  return ( // Render avatar display and file picker overlay
    // Vertical centered container
    <div className="flex flex-col items-center space-y-3"> 
      <div className="relative group w-24 h-24">
        <img // Display current or preview avatar image
          src={preview || currentAvatarUrl || FALLBACK_AVATAR} // Use preview or fallback URL
          alt="Avatar" // Accessible alt text
        className="w-24 h-24 rounded-full object-cover border-4 border-indigo-500/50 shadow-xl" // Circular cropped avatar styling
        />
        <label className="absolute inset-0 rounded-full bg-black/60 flex flex-col items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer">
          <Camera className="w-6 h-6 text-white mb-1" />
          <span className="text-[10px] font-bold text-white uppercase">Upload</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFileChange}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>
      {uploading && ( // Conditionally render upload status message // Pulsing status text styling
      // Inform user upload is in flight
        <p className="text-xs text-indigo-400 font-bold animate-pulse"> 
          Uploading to Supabase Storage... 
        </p>
      )}
    </div>
  );
}
