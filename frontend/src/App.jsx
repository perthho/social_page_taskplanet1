import React, { useState, useEffect, useCallback, useRef } from 'react';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import CreatePostCard from './components/CreatePostCard';
import PostCard from './components/PostCard';
import AuthScreen from './components/AuthScreen';
import LikesModal from './components/LikesModal';
import {
  authApi,
  postsApi,
  getStoredToken,
  getStoredUser,
  saveSession,
  clearSession,
} from './services/api';

const PAGE_LIMIT = 8;

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [totalPosts, setTotalPosts] = useState(0);
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [feedError, setFeedError] = useState('');
  const [toast, setToast] = useState(null);

  const [likesPost, setLikesPost] = useState(null);
  const [activeTab, setActiveTab] = useState('feed');

  const composerRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    window.clearTimeout(window.__tpToastTimer);
    window.__tpToastTimer = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Verify stored session credentials before opening the home page
  useEffect(() => {
    const token = getStoredToken();
    const cachedUser = getStoredUser();

    if (!token) {
      setCheckingAuth(false);
      return;
    }

    authApi
      .me()
      .then(({ user: freshUser }) => {
        setUser(freshUser);
        saveSession(token, freshUser);
      })
      .catch(() => {
        clearSession();
        setUser(null);
        if (cachedUser) {
          showToast('Session expired. Please log in again.', 'info');
        }
      })
      .finally(() => {
        setCheckingAuth(false);
      });
  }, [showToast]);

  const fetchFeed = useCallback(async (pageToLoad = 1, append = false) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoadingFeed(true);
      setFeedError('');
    }

    try {
      const data = await postsApi.getFeed(pageToLoad, PAGE_LIMIT);
      setPosts((prev) => {
        if (!append) return data.posts;
        const existingIds = new Set(prev.map((p) => p.id));
        return [...prev, ...data.posts.filter((p) => !existingIds.has(p.id))];
      });
      setPage(data.pagination.page);
      setHasMore(data.pagination.hasMore);
      setTotalPosts(data.pagination.total);
    } catch (err) {
      setFeedError(err.message || 'Could not load posts. Please try again.');
    } finally {
      setLoadingFeed(false);
      setLoadingMore(false);
    }
  }, []);

  // Fetch the feed only after the user is authenticated and enters the home page
  useEffect(() => {
    if (user) {
      fetchFeed(1, false);
    }
  }, [user, fetchFeed]);

  const handleAuthenticate = async (mode, payload) => {
    const result =
      mode === 'signup'
        ? await authApi.signup(payload)
        : await authApi.login(payload);

    saveSession(result.token, result.user);
    setUser(result.user);
    setActiveTab('feed');
    showToast(
      mode === 'signup'
        ? `Welcome to TaskPlanet Social, @${result.user.username}!`
        : `Welcome back, @${result.user.username}!`
    );
  };

  const handleLogout = () => {
    clearSession();
    setUser(null);
    setPosts([]);
    setTotalPosts(0);
    setPage(1);
    setHasMore(false);
    setLikesPost(null);
    setActiveTab('feed');
    showToast('You have been logged out.', 'info');
  };

  const handleCreatePost = async (payload) => {
    const { post } = await postsApi.create(payload);
    setPosts((prev) => [post, ...prev]);
    setTotalPosts((prev) => prev + 1);
    showToast('Post published!');
  };

  // Instant optimistic like toggle, synced with backend response
  const handleToggleLike = async (postId) => {
    if (!user) return;

    let previousPosts = null;
    setPosts((prev) => {
      previousPosts = prev;
      return prev.map((post) => {
        if (post.id !== postId) return post;
        const alreadyLiked = post.likes.some((l) => l.userId === user.id);
        const nextLikes = alreadyLiked
          ? post.likes.filter((l) => l.userId !== user.id)
          : [...post.likes, { userId: user.id, username: user.username }];
        return {
          ...post,
          likes: nextLikes,
          likesCount: nextLikes.length,
        };
      });
    });

    try {
      const { post: updated } = await postsApi.toggleLike(postId);
      setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setLikesPost((prev) => (prev && prev.id === updated.id ? updated : prev));
    } catch (err) {
      if (previousPosts) setPosts(previousPosts);
      showToast(err.message || 'Could not update like.', 'error');
    }
  };

  // Instant optimistic comment addition, replaced with server-saved comment
  const handleAddComment = async (postId, text) => {
    if (!user) return;

    const tempId = `temp-${Date.now()}`;
    const optimisticComment = {
      id: tempId,
      userId: user.id,
      username: user.username,
      avatarColor: user.avatarColor,
      text,
      createdAt: new Date().toISOString(),
    };

    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? {
              ...post,
              comments: [...post.comments, optimisticComment],
              commentsCount: post.commentsCount + 1,
            }
          : post
      )
    );

    try {
      const { post: updated } = await postsApi.addComment(postId, text);
      setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } catch (err) {
      setPosts((prev) =>
        prev.map((post) =>
          post.id === postId
            ? {
                ...post,
                comments: post.comments.filter((c) => c.id !== tempId),
                commentsCount: Math.max(0, post.commentsCount - 1),
              }
            : post
        )
      );
      throw err;
    }
  };

  const handleDeletePost = async (postId) => {
    try {
      await postsApi.remove(postId);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      setTotalPosts((prev) => Math.max(0, prev - 1));
      showToast('Post deleted.', 'info');
    } catch (err) {
      showToast(err.message || 'Could not delete post.', 'error');
    }
  };

  const scrollToTop = () => {
    setActiveTab('feed');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToComposer = () => {
    setActiveTab('create');
    composerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const textarea = composerRef.current?.querySelector('textarea');
    if (textarea) {
      setTimeout(() => textarea.focus(), 250);
    }
  };

  const handleAccountTab = () => {
    setActiveTab('account');
    showToast(`Signed in as @${user.username}`, 'info');
  };

  // Loading state while validating saved token
  if (checkingAuth) {
    return (
      <div className="auth-page auth-loading">
        <div className="spinner" aria-label="Checking session" />
        <p>Checking your session...</p>
      </div>
    );
  }

  // First screen: Login / Sign up gate
  if (!user) {
    return (
      <>
        <AuthScreen onAuthenticate={handleAuthenticate} />
        {toast && (
          <div className={`toast toast-${toast.type}`} role="status">
            {toast.message}
          </div>
        )}
      </>
    );
  }

  // Home page: Social Feed (only after credentials are verified)
  return (
    <div className="app-shell">
      <Header
        user={user}
        onLogout={handleLogout}
        onScrollTop={scrollToTop}
      />

      <main className="main-container">
        <div className="feed-banner">
          <div>
            <h1>Social Feed</h1>
            <p>Connect, share updates, and engage with the community.</p>
          </div>
          <span className="feed-count-pill">
            {totalPosts} {totalPosts === 1 ? 'post' : 'posts'}
          </span>
        </div>

        <CreatePostCard
          user={user}
          onCreatePost={handleCreatePost}
          composerRef={composerRef}
        />

        {feedError && (
          <div className="card error-card">
            <p>{feedError}</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => fetchFeed(1, false)}>
              Retry
            </button>
          </div>
        )}

        {loadingFeed ? (
          <div className="feed-list">
            {[1, 2, 3].map((n) => (
              <div key={n} className="card skeleton-card" aria-hidden="true">
                <div className="skeleton-row">
                  <div className="skeleton skeleton-avatar" />
                  <div className="skeleton-meta">
                    <div className="skeleton skeleton-line short" />
                    <div className="skeleton skeleton-line xshort" />
                  </div>
                </div>
                <div className="skeleton skeleton-line" />
                <div className="skeleton skeleton-line medium" />
              </div>
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="card empty-card">
            <h3>No posts yet</h3>
            <p>Be the first to share a thought or photo on TaskPlanet Social!</p>
          </div>
        ) : (
          <>
            <div className="feed-list">
              {posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  currentUser={user}
                  onToggleLike={handleToggleLike}
                  onAddComment={handleAddComment}
                  onDeletePost={handleDeletePost}
                  onShowLikes={setLikesPost}
                />
              ))}
            </div>

            {hasMore && (
              <div className="pagination-wrap">
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={loadingMore}
                  onClick={() => fetchFeed(page + 1, true)}
                >
                  {loadingMore ? 'Loading more posts...' : 'Load more posts'}
                </button>
              </div>
            )}
          </>
        )}
      </main>

      <BottomNav
        user={user}
        activeTab={activeTab}
        onSelectFeed={scrollToTop}
        onSelectCreate={scrollToComposer}
        onSelectAccount={handleAccountTab}
      />

      <LikesModal post={likesPost} onClose={() => setLikesPost(null)} />

      {toast && (
        <div className={`toast toast-${toast.type}`} role="status">
          {toast.message}
        </div>
      )}
    </div>
  );
}
