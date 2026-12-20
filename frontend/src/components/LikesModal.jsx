import React from 'react';
import { CloseIcon, HeartIcon } from './Icons';

export default function LikesModal({ post, onClose }) {
  if (!post) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="likes-modal-title"
      onClick={onClose}
    >
      <div className="modal-card modal-card-sm" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-row">
            <span className="likes-badge-icon">
              <HeartIcon filled size={16} />
            </span>
            <h2 id="likes-modal-title">
              Likes ({post.likesCount})
            </h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <CloseIcon size={20} />
          </button>
        </div>

        {post.likes.length === 0 ? (
          <p className="comments-empty">No likes yet.</p>
        ) : (
          <ul className="likes-list">
            {post.likes.map((like) => (
              <li key={like.userId} className="likes-list-item">
                <span className="likes-avatar">{like.username.slice(0, 2).toUpperCase()}</span>
                <span className="likes-username">@{like.username}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
