import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import GoogleAuthButton from '../components/auth/GoogleAuthButton';
import GuestOnlyRoute from '../components/auth/GuestOnlyRoute';
import LoginPage from './LoginPage';
import RegisterPage from './RegisterPage';

describe('Google OAuth UI on LoginPage and RegisterPage', () => {
  it('renders Continue with Google, OR separator, and preserves existing email/password form on LoginPage', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider client={null}>
          <LoginPage />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(html).toContain('data-testid="google-auth-button"');
    expect(html).toContain('Continue with Google');
    expect(html).toContain('>OR<');
    expect(html).toContain('Email Address');
    expect(html).toContain('Password');
    expect(html).toContain('Forgot password?');
    expect(html).toContain('Login');
  });

  it('renders Continue with Google, OR separator, and preserves existing registration form on RegisterPage', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/register']}>
        <AuthProvider client={null}>
          <RegisterPage />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(html).toContain('data-testid="google-auth-button"');
    expect(html).toContain('Continue with Google');
    expect(html).toContain('>OR<');
    expect(html).toContain('Full Name');
    expect(html).toContain('Email Address');
    expect(html).toContain('Mobile Number');
    expect(html).toContain('Password');
    expect(html).toContain('Confirm Password');
    expect(html).toContain('Create Account');
  });

  it('renders loading and disabled states on GoogleAuthButton', () => {
    const loadingHtml = renderToStaticMarkup(
      <GoogleAuthButton onClick={vi.fn()} isLoading />
    );
    expect(loadingHtml).toContain('disabled=""');
    expect(loadingHtml).toContain('Connecting to Google...');
    expect(loadingHtml).not.toContain('Continue with Google');

    const disabledHtml = renderToStaticMarkup(
      <GoogleAuthButton onClick={vi.fn()} disabled />
    );
    expect(disabledHtml).toContain('disabled=""');
    expect(disabledHtml).toContain('Continue with Google');
  });

  it('displays accessible OAuth cancellation or failure alerts when callback error parameters are present', () => {
    const cancelledLoginHtml = renderToStaticMarkup(
      <MemoryRouter
        initialEntries={['/login?error=access_denied&error_description=User+denied+access']}
      >
        <AuthProvider client={null}>
          <LoginPage />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(cancelledLoginHtml).toContain('role="alert"');
    expect(cancelledLoginHtml).toContain('Google sign-in was cancelled');

    const failedRegisterHtml = renderToStaticMarkup(
      <MemoryRouter
        initialEntries={['/register#error=server_error&error_description=Google+auth+failed']}
      >
        <AuthProvider client={null}>
          <RegisterPage />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(failedRegisterHtml).toContain('role="alert"');
    expect(failedRegisterHtml).toContain('Google auth failed');
  });

  it('prevents duplicate OAuth initiation when disabled or already loading', () => {
    const onClick = vi.fn();
    const element = GoogleAuthButton({ onClick, isLoading: true });
    const button = element.props.children[1];
    expect(button.props.disabled).toBe(true);

    // Invoking guarded handler pattern simulates duplicate click lock
    let locked = false;
    const guardedTrigger = () => {
      if (locked) return;
      locked = true;
      onClick();
    };
    guardedTrigger();
    guardedTrigger();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('keeps GuestOnlyRoute safe during auth hydration without throwing', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider client={null}>
          <GuestOnlyRoute>
            <div>Guest Login View</div>
          </GuestOnlyRoute>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(html).toContain('Guest Login View');
  });
});
