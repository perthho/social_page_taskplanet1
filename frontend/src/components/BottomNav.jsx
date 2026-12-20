import React from 'react';
import { HomeIcon, PlusSquareIcon, UserIcon } from './Icons';

export default function BottomNav({ user, activeTab, onSelectFeed, onSelectCreate, onSelectAccount }) {
  return (
    <nav className="bottom-nav" aria-label="Primary navigation">
      <button
        type="button"
        className={`bottom-nav-item ${activeTab === 'feed' ? 'active' : ''}`}
        onClick={onSelectFeed}
      >
        <HomeIcon size={21} />
        <span>Social</span>
      </button>

      <button
        type="button"
        className={`bottom-nav-item ${activeTab === 'create' ? 'active' : ''}`}
        onClick={onSelectCreate}
      >
        <PlusSquareIcon size={21} />
        <span>Post</span>
      </button>

      <button
        type="button"
        className={`bottom-nav-item ${activeTab === 'account' ? 'active' : ''}`}
        onClick={onSelectAccount}
      >
        <UserIcon size={21} />
        <span>{user ? user.username : 'Account'}</span>
      </button>
    </nav>
  );
}
