// auth.js: account registration, authentication, password recovery and sign out for citizens (Supabase Auth, email + password).
import { sb } from './supabase';

// Supabase error pattern -> clear message shown to the user. The first match wins.
const REGISTER = [
  [/invalid login credentials/i, 'Incorrect email or password. If you do not have an account, select "Create an account".'],
  [/already registered|already been registered/i, 'An account with this email address already exists. Please sign in.'],
  [/different from the old password/i, 'The new password must be different from the current password.'],
  [/password should be at least|weak password/i, 'The password does not meet the requirements. Use at least 6 characters.'],
  [
    /rate limit|only request this after|over_email_send_rate_limit/i,
    'Email sending limit reached on the server. If your account was already created, confirm your email or try Sign In, or configure Custom SMTP in Supabase.',
  ],
  [/token.*(expired|invalid)|expired|otp/i, 'The verification code is incorrect or has expired. Request a new code.'],
  [/network|fetch|timeout/i, 'No internet connection. Connect to a network and try again.'],
];

const register = (message = '') =>
  REGISTER.find(([pattern]) => pattern.test(message))?.[1] || message || 'An unexpected error occurred. Please try again.';

// Every Supabase call below uses this: if there is an error, throw it with a friendly message.
function check(error) {
  if (error) throw new Error(register(error.message));
}

// Registers an account with email confirmation enabled and stores fullName in user metadata.
export async function signUp(email, password, fullName, privacyVersion) {
  const cleanEmail = email.trim().toLowerCase();
  const { data, error } = await sb.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: {
        full_name: fullName,
        // record which version of the Privacy Notice the citizen accepted, and when
        privacy_accepted_version: privacyVersion || null,
        privacy_accepted_at: new Date().toISOString(),
      },
    },
  });

  if (error) {
    // If Supabase rate-limited the confirmation email after creating/seeing the user,
    // surface the clear guidance rather than a generic dead-end error.
    throw new Error(register(error.message));
  }

  // When email confirmation is enabled in Supabase, data.session is null until confirmed.
  if (!data.session) {
    throw new Error('A confirmation email has been sent. Confirm your email address, then sign in.');
  }

  return data.user;
}

// Helper to resend a signup confirmation email when needed
export async function resendConfirmation(email) {
  const { error } = await sb.auth.resend({
    type: 'signup',
    email: email.trim().toLowerCase(),
  });
  check(error);
}

export async function signIn(email, password) {
  const { data, error } = await sb.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  check(error);
  return data.user;
}

export const signOut = () => sb.auth.signOut();

// ----- Password recovery (3 steps, no web link required) -----

export async function sendResetCode(email) {
  check((await sb.auth.resetPasswordForEmail(email.trim().toLowerCase())).error);
}

export async function verifyResetCode(email, code) {
  check((await sb.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code, type: 'recovery' })).error);
}

export async function setNewPassword(password) {
  check((await sb.auth.updateUser({ password })).error);
}