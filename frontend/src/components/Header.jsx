import React from 'react';
import Avatar from './Avatar';
import { LogOutIcon, SparklesIcon } from './Icons';

export default function Header({ user, onOpenAuth, onLogout, onScrollTop }) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <button type="button" className="brand" onClick={onScrollTop}>
          <span className="brand-badge">
            <SparklesIcon size={18} />
          </span>
          <span className="brand-text">
            <span className="brand-title">TaskPlanet</span>
            <span className="brand-sub">Social</span>
          </span>
        </button>

        <div className="topbar-actions">
          {user ? (
            <>
              <div className="user-pill">
                <Avatar username={user.username} color={user.avatarColor} size="sm" />
                <span className="user-pill-name">@{user.username}</span>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={onLogout}
                title="Log out"
              >
                <LogOutIcon size={16} />
                <span className="hide-mobile">Log out</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onOpenAuth('login')}
              >
                Log in
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onOpenAuth('signup')}
              >
                Sign up
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
