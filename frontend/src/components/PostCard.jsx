import React, { useState } from 'react';
import Avatar from './Avatar';
import { HeartIcon, CommentIcon, TrashIcon, SendIcon } from './Icons';
import { formatTimeAgo } from '../utils/time';

function buildLikesSummary(likes) {
  if (!likes || likes.length === 0) return '';
  if (likes.length === 1) return `Liked by ${likes[0].username}`;
  if (likes.length === 2) return `Liked by ${likes[0].username} and ${likes[1].username}`;
  return `Liked by ${likes[0].username}, ${likes[1].username} and ${likes.length - 2} other${
    likes.length - 2 === 1 ? '' : 's'
  }`;
}

export default function PostCard({
  post,
  currentUser,
  onToggleLike,
  onAddComment,
  onDeletePost,
  onShowLikes,
  onRequireAuth,
}) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isLiked = currentUser
    ? post.likes.some((like) => like.userId === currentUser.id)
    : false;

  const isOwner = currentUser && post.author === currentUser.id;
  const likesSummary = buildLikesSummary(post.likes);

  const handleLikeClick = () => {
    if (!currentUser) {
      onRequireAuth('login');
      return;
    }
    onToggleLike(post.id);
  };

  const handleCommentToggle = () => {
    setCommentsOpen((prev) => !prev);
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth('login');
      return;
    }

    const trimmed = commentText.trim();
    if (!trimmed) return;

    setCommentError('');
    setCommentSubmitting(true);
    try {
      await onAddComment(post.id, trimmed);
      setCommentText('');
      setCommentsOpen(true);
    } catch (err) {
      setCommentError(err.message || 'Could not post comment.');
    } finally {
      setCommentSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this post permanently?')) return;
    setDeleting(true);
    try {
      await onDeletePost(post.id);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <article className="card post-card">
      <div className="post-header">
        <div className="post-author">
          <Avatar username={post.username} color={post.avatarColor} size="md" />
          <div className="post-author-meta">
            <span className="post-username">{post.username}</span>
            <span className="post-time">{formatTimeAgo(post.createdAt)}</span>
          </div>
        </div>

        {isOwner && (
          <button
            type="button"
            className="icon-btn icon-btn-danger"
            onClick={handleDelete}
            disabled={deleting}
            title="Delete post"
            aria-label="Delete post"
          >
            <TrashIcon size={17} />
          </button>
        )}
      </div>

      {post.text && <p className="post-text">{post.text}</p>}

      {post.imageUrl && (
        <div className="post-image-wrap">
          <img
            src={post.imageUrl}
            alt={`Post by ${post.username}`}
            loading="lazy"
            className="post-image"
          />
        </div>
      )}

      {(post.likesCount > 0 || post.commentsCount > 0) && (
        <div className="post-stats">
          {post.likesCount > 0 ? (
            <button
              type="button"
              className="stat-link"
              onClick={() => onShowLikes(post)}
              title="View everyone who liked this post"
            >
              {likesSummary}
            </button>
          ) : (
            <span />
          )}

          {post.commentsCount > 0 && (
            <button type="button" className="stat-link" onClick={handleCommentToggle}>
              {post.commentsCount} {post.commentsCount === 1 ? 'comment' : 'comments'}
            </button>
          )}
        </div>
      )}

      <div className="post-actions">
        <button
          type="button"
          className={`action-btn ${isLiked ? 'liked' : ''}`}
          onClick={handleLikeClick}
          aria-pressed={isLiked}
        >
          <HeartIcon filled={isLiked} size={19} />
          <span>{post.likesCount > 0 ? `Like · ${post.likesCount}` : 'Like'}</span>
        </button>

        <button
          type="button"
          className={`action-btn ${commentsOpen ? 'active' : ''}`}
          onClick={handleCommentToggle}
        >
          <CommentIcon size={19} />
          <span>{post.commentsCount > 0 ? `Comment · ${post.commentsCount}` : 'Comment'}</span>
        </button>
      </div>

      {commentsOpen && (
        <div className="comments-section">
          {post.comments.length === 0 ? (
            <p className="comments-empty">No comments yet. Be the first to reply!</p>
          ) : (
            <ul className="comments-list">
              {post.comments.map((comment) => (
                <li key={comment.id} className="comment-item">
                  <Avatar username={comment.username} color={comment.avatarColor} size="sm" />
                  <div className="comment-bubble">
                    <div className="comment-meta">
                      <span className="comment-username">{comment.username}</span>
                      <span className="comment-time">{formatTimeAgo(comment.createdAt)}</span>
                    </div>
                    <p className="comment-text">{comment.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <form className="comment-form" onSubmit={handleCommentSubmit}>
            <input
              type="text"
              placeholder={
                currentUser
                  ? 'Write a comment...'
                  : 'Log in to add a comment...'
              }
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onFocus={() => {
                if (!currentUser) {
                  onRequireAuth('login');
                }
              }}
              maxLength={500}
            />
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={commentSubmitting || !commentText.trim()}
              aria-label="Send comment"
            >
              <SendIcon size={15} />
            </button>
          </form>
          {commentError && <div className="alert alert-error mt-sm">{commentError}</div>}
        </div>
      )}
    </article>
  );
}
