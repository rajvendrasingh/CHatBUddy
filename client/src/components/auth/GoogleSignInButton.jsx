import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const GoogleSignInButton = ({ onSuccess, onError, disabled = false }) => {
  if (!clientId || disabled) {
    return (
      <button
        type="button"
        disabled
        className="w-full rounded-lg border border-dark-border px-4 py-2.5 text-sm font-medium text-text-secondary disabled:opacity-60"
        title={!clientId ? 'Set VITE_GOOGLE_CLIENT_ID to enable Google sign-in' : undefined}
      >
        {!clientId ? 'Continue with Google (not configured)' : 'Signing in...'}
      </button>
    );
  }

  return (
    <GoogleOAuthProvider clientId={clientId}>
      <GoogleLogin
        onSuccess={(response) => {
          if (response.credential) onSuccess(response.credential);
          else onError(new Error('Google did not return a sign-in credential'));
        }}
        onError={() => onError(new Error('Google sign-in failed or was cancelled'))}
        theme="outline"
        size="large"
        shape="rect"
        text="continue_with"
        width="320"
      />
    </GoogleOAuthProvider>
  );
};

export default GoogleSignInButton;
