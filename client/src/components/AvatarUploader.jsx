import React, { useState } from 'react'; // Import React and useState hook for component state
import { Camera } from 'lucide-react'; // Import Camera icon for upload overlay
import axios from 'axios'; // Import Axios HTTP client for API requests
import { SERVER_URL } from '../config'; // Import backend server base URL

const FALLBACK_AVATAR = // Default avatar URL when user has no custom avatar
  import.meta.env.VITE_DEFAULT_AVATAR_URL || // Prefer explicit default avatar env var if set
  `${import.meta.env.VITE_SUPABASE_URL || ''}/storage/v1/object/public/${ // Build public Supabase Storage URL
    import.meta.env.VITE_SUPABASE_BUCKET || 'uno-avatars' // Use configured bucket or default to uno-avatars
  }/default_avatar.png`; // Default avatar filename inside bucket

export default function AvatarUploader({ userId, currentAvatarUrl, onAvatarUpdated }) { // Avatar upload UI component
  const [uploading, setUploading] = useState(false); // Track whether upload request is in progress
  const [preview, setPreview] = useState(currentAvatarUrl); // Track displayed image preview URL

  const handleFileChange = async (e) => { // Handle file selection from hidden file input
    const file = e.target.files[0]; // Grab first selected file
    if (!file) return; // Exit early if no file was chosen

    setPreview(URL.createObjectURL(file)); // Show immediate local object URL preview
    setUploading(true); // Enter uploading state

    const formData = new FormData(); // Create multipart form payload
    formData.append('avatar', file); // Attach image file under 'avatar' field
    formData.append('userId', userId); // Attach user ID for ownership/storage path

    try { // Attempt upload to backend API
      const res = await axios.post(`${SERVER_URL}/api/upload/avatar`, formData); // Send multipart POST request
      if (res.data?.avatarUrl) { // Check if server returned a new avatar URL
        onAvatarUpdated(res.data.avatarUrl); // Notify parent component of updated avatar
      }
    } catch (err) { // Handle network or server errors
      console.error('Avatar upload failed:', err); // Log error details for debugging
      const reason = err.response?.data?.message || err.message; // Extract readable failure message
      alert(`Avatar upload failed: ${reason}`); // Alert user that upload failed
      setPreview(currentAvatarUrl); // Revert preview back to previous avatar URL
    } finally { // Always run cleanup after request finishes
      setUploading(false); // Reset uploading indicator
    }
  };

  return ( // Render avatar display and file picker overlay
    <div className="flex flex-col items-center space-y-3"> // Vertical centered container
      <div className="relative group w-24 h-24"> // Fixed 96x96px hover-group wrapper
        <img // Display current or preview avatar image
          src={preview || FALLBACK_AVATAR} // Use preview or fallback URL
          alt="Avatar" // Accessible alt text
        className="w-24 h-24 rounded-full object-cover border-4 border-indigo-500/50 shadow-xl" // Circular cropped avatar styling
        />
        <label className="absolute inset-0 rounded-full bg-black/60 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"> // Hover overlay acting as file trigger
          <Camera className="w-6 h-6 text-white mb-1" /> // Camera icon inside hover overlay
          <span className="text-[10px] font-bold text-white uppercase">Upload</span> // Label inside hover overlay
          <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" /> // Hidden native image file input
        </label>
      </div>
      {uploading && ( // Conditionally render upload status message
        <p className="text-xs text-indigo-400 font-bold animate-pulse"> // Pulsing status text styling
          Uploading to Supabase Storage... // Inform user upload is in flight
        </p>
      )}
    </div>
  );
}
