import type {
  PasskeyOptions,
  PasskeyView,
  SignInResult,
  WebauthnOptions,
} from '@sage/shared';
import {
  browserSupportsWebAuthn,
  platformAuthenticatorIsAvailable,
  browserSupportsWebAuthnAutofill,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
  startAuthentication,
  startRegistration,
  WebAuthnAbortService,
  WebAuthnError,
} from '@simplewebauthn/browser';
import { api, ApiError } from './api';

export const supportsPasskeys = () => browserSupportsWebAuthn();
/** This device can make a passkey itself (Face ID, Touch ID, Windows Hello…). */
export const deviceCanMakePasskeys = () =>
  browserSupportsWebAuthn()
    ? platformAuthenticatorIsAvailable()
    : Promise.resolve(false);
export { browserSupportsWebAuthnAutofill as supportsPasskeyAutofill };

/** Stops a waiting passkey prompt, such as autofill when leaving the screen. */
export const cancelPasskeyPrompt = () => WebAuthnAbortService.cancelCeremony();

/** The person closed the passkey prompt, or it was replaced by another one. */
export function passkeyCancelled(err: unknown) {
  if (err instanceof WebAuthnError && err.code === 'ERROR_CEREMONY_ABORTED') {
    return true;
  }
  return (
    err instanceof Error &&
    (err.name === 'NotAllowedError' || err.name === 'AbortError')
  );
}

export function passkeyErrorMessage(err: unknown) {
  if (
    err instanceof WebAuthnError &&
    err.code === 'ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED'
  ) {
    return 'This device already has a passkey for Sage.';
  }
  if (err instanceof ApiError) return err.message;
  return 'The passkey didn’t work. Try again, or use another way.';
}

const ask = (options: Record<string, unknown>, autofill = false) =>
  startAuthentication({
    optionsJSON: options as unknown as PublicKeyCredentialRequestOptionsJSON,
    useBrowserAutofill: autofill,
  });

/** Passkey alone, from the sign-in screen (button or autofill). */
export async function signInWithPasskey(autofill = false) {
  const { token, options } = await api<PasskeyOptions>(
    '/auth/passkey/options',
    { method: 'POST' },
  );
  const credential = await ask(options, autofill);
  return api<SignInResult>('/auth/passkey/verify', {
    body: { token, credential },
  });
}

/** Passkey as the second step of a sign-in. */
export async function passkeySecondStep(token: string) {
  const { options } = await api<WebauthnOptions>(
    '/auth/challenge/passkey-options',
    { body: { token } },
  );
  const credential = await ask(options);
  return api<SignInResult>('/auth/challenge/passkey', {
    body: { token, credential },
  });
}

/** Passkey to confirm it's you before a sensitive change. */
export async function passkeyStepUp() {
  const { options } = await api<WebauthnOptions>(
    '/auth/step-up/passkey-options',
    { method: 'POST' },
  );
  const credential = await ask(options);
  await api('/auth/step-up/passkey', { body: { credential } });
}

/** Adds a passkey on this device. Needs a fresh confirmation first. */
export async function addPasskey() {
  const { token, options } = await api<PasskeyOptions>(
    '/auth/passkeys/options',
    { method: 'POST' },
  );
  const credential = await startRegistration({
    optionsJSON: options as unknown as PublicKeyCredentialCreationOptionsJSON,
  });
  return api<PasskeyView>('/auth/passkeys', { body: { token, credential } });
}
