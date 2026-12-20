// Google Identity Services ("Sign in with Google") for the login and /join
// pages. The credential it gives is sent to the backend as is: the page never
// decodes it to decide anything.

export const GOOGLE_CLIENT_ID = process.env.VUE_APP_GOOGLE_CLIENT_ID || "";
const GSI_SRC = "https://accounts.google.com/gsi/client";

// Loads the script once per page; later calls reuse it.
let gsiPromise = null;
function loadGoogleIdentity() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!gsiPromise) {
    gsiPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = GSI_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => {
        gsiPromise = null;
        script.remove();
        reject(new Error("Google sign-in could not be loaded"));
      };
      document.head.appendChild(script);
    });
  }
  return gsiPromise;
}

// Resolves true once Google is ready (call renderGoogleButton next), false
// when there's no client ID or the script didn't load.
export async function prepareGoogle(onCredential) {
  if (!GOOGLE_CLIENT_ID) return false;
  try {
    await loadGoogleIdentity();
  } catch (e) {
    return false;
  }
  window.google.accounts.id.initialize({
    client_id: GOOGLE_CLIENT_ID,
    callback: ({ credential }) => onCredential(credential),
  });
  return true;
}

export function renderGoogleButton(el, text = "signin_with") {
  if (!el || !window.google?.accounts?.id) return;
  window.google.accounts.id.renderButton(el, {
    theme: "outline",
    size: "large",
    text,
    width: 320,
  });
}
