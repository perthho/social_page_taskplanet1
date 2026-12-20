import React, { useState } from 'react';
import { SparklesIcon } from './Icons';

export default function AuthScreen({ onAuthenticate }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isSignup = mode === 'signup';

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await onAuthenticate(mode, {
        username: username.trim(),
        email: email.trim(),
        password,
      });
    } catch (err) {
      setError(err.message || 'Invalid credentials. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-layout">
        <div className="auth-brand-panel">
          <div className="auth-brand-row">
            <span className="brand-badge">
              <SparklesIcon size={20} />
            </span>
            <span className="auth-brand-name">TaskPlanet Social</span>
          </div>
          <h1>Connect, share, and stay inspired.</h1>
          <p>
            Share text updates or photos, explore the community feed, like posts,
            and join conversations in real time.
          </p>
          <ul className="auth-highlights">
            <li>Post text, images, or both</li>
            <li>Like and comment with instant updates</li>
            <li>See everyone who liked or commented</li>
          </ul>
        </div>

        <div className="auth-card">
          <div className="auth-card-header">
            <h2>{isSignup ? 'Create your account' : 'Welcome back'}</h2>
            <p>
              {isSignup
                ? 'Sign up to enter the TaskPlanet Social feed.'
                : 'Log in with your email and password to continue.'}
            </p>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={!isSignup}
              className={`auth-tab ${!isSignup ? 'active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Log in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isSignup}
              className={`auth-tab ${isSignup ? 'active' : ''}`}
              onClick={() => switchMode('signup')}
            >
              Sign up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            {isSignup && (
              <label className="field">
                <span>Username</span>
                <input
                  type="text"
                  placeholder="e.g. parth_dev"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  minLength={2}
                  maxLength={30}
                  autoComplete="username"
                  autoFocus
                />
              </label>
            )}

            <label className="field">
              <span>Email address</span>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                autoFocus={!isSignup}
              />
            </label>

            <label className="field">
              <span>Password</span>
              <input
                type="password"
                placeholder={isSignup ? 'At least 6 characters' : 'Enter your password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                autoComplete={isSignup ? 'new-password' : 'current-password'}
              />
            </label>

            {error && <div className="alert alert-error">{error}</div>}

            <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
              {submitting
                ? isSignup
                  ? 'Creating account...'
                  : 'Checking credentials...'
                : isSignup
                ? 'Sign up & Continue'
                : 'Log in'}
            </button>
          </form>

          <p className="auth-switch-hint">
            {isSignup ? 'Already have an account? ' : "Don't have an account? "}
            <button
              type="button"
              className="link-inline"
              onClick={() => switchMode(isSignup ? 'login' : 'signup')}
            >
              {isSignup ? 'Log in' : 'Sign up'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
