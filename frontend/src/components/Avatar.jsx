import React from 'react';
import { getInitials } from '../utils/time';

export default function Avatar({ username, color = '#2563eb', size = 'md' }) {
  return (
    <div
      className={`avatar avatar-${size}`}
      style={{ backgroundColor: color }}
      title={username}
      aria-hidden="true"
    >
      {getInitials(username)}
    </div>
  );
}
