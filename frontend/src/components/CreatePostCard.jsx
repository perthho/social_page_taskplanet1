import React, { useState, useRef } from 'react';
import Avatar from './Avatar';
import { ImageIcon, LinkIcon, CloseIcon, SendIcon } from './Icons';
import { compressImageToDataUrl } from '../utils/image';

export default function CreatePostCard({ user, onCreatePost, onRequireAuth, composerRef }) {
  const [text, setText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
  const [error, setError] = useState('');
  const [processingImage, setProcessingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setProcessingImage(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setImageUrl(dataUrl);
      setShowUrlInput(false);
      setUrlDraft('');
    } catch (err) {
      setError(err.message || 'Could not process image.');
    } finally {
      setProcessingImage(false);
      e.target.value = '';
    }
  };

  const handleApplyUrl = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      setShowUrlInput(false);
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error();
      }
      setImageUrl(trimmed);
      setError('');
      setShowUrlInput(false);
    } catch {
      setError('Please enter a valid image URL starting with http:// or https://');
    }
  };

  const handleClearImage = () => {
    setImageUrl('');
    setUrlDraft('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth('login');
      return;
    }

    const trimmedText = text.trim();
    const trimmedImage = imageUrl.trim();

    if (!trimmedText && !trimmedImage) {
      setError('Write something or attach an image to share a post.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await onCreatePost({ text: trimmedText, imageUrl: trimmedImage });
      setText('');
      setImageUrl('');
      setUrlDraft('');
      setShowUrlInput(false);
    } catch (err) {
      setError(err.message || 'Could not publish your post.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card composer-card" ref={composerRef}>
      {!user ? (
        <div className="composer-guest">
          <div className="composer-guest-text">
            <h3>Share something with the community</h3>
            <p>Post thoughts, photos, or updates — text or image (or both).</p>
          </div>
          <div className="composer-guest-actions">
            <button type="button" className="btn btn-primary" onClick={() => onRequireAuth('signup')}>
              Create account
            </button>
            <button type="button" className="btn btn-outline" onClick={() => onRequireAuth('login')}>
              Log in
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="composer-top">
            <Avatar username={user.username} color={user.avatarColor} size="md" />
            <div className="composer-input-wrap">
              <textarea
                rows={3}
                placeholder={`What's on your mind, ${user.username}?`}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  if (error) setError('');
                }}
                maxLength={2000}
              />
              {text.length > 1800 && (
                <span className="char-count">{text.length}/2000</span>
              )}
            </div>
          </div>

          {showUrlInput && (
            <div className="url-input-row">
              <input
                type="url"
                placeholder="Paste image URL (https://...)"
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleApplyUrl();
                  }
                }}
              />
              <button type="button" className="btn btn-outline btn-sm" onClick={handleApplyUrl}>
                Attach
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowUrlInput(false)}
                aria-label="Cancel image URL"
              >
                <CloseIcon size={16} />
              </button>
            </div>
          )}

          {imageUrl && (
            <div className="composer-preview">
              <img src={imageUrl} alt="Post preview" onError={() => setError('Preview failed to load. Check the image URL.')} />
              <button
                type="button"
                className="preview-remove"
                onClick={handleClearImage}
                aria-label="Remove attached image"
              >
                <CloseIcon size={16} />
              </button>
            </div>
          )}

          {error && <div className="alert alert-error mt-sm">{error}</div>}

          <div className="composer-actions">
            <div className="composer-tools">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleFileChange}
                hidden
              />
              <button
                type="button"
                className="tool-btn"
                onClick={() => fileInputRef.current?.click()}
                disabled={processingImage}
              >
                <ImageIcon size={18} />
                <span>{processingImage ? 'Loading...' : 'Photo'}</span>
              </button>

              <button
                type="button"
                className="tool-btn"
                onClick={() => setShowUrlInput((prev) => !prev)}
              >
                <LinkIcon size={18} />
                <span>Image URL</span>
              </button>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || processingImage || (!text.trim() && !imageUrl.trim())}
            >
              <SendIcon size={16} />
              <span>{submitting ? 'Posting...' : 'Post'}</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
