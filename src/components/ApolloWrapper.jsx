import { useLayoutEffect } from 'react';
import { ApolloClient, createHttpLink, InMemoryCache } from '@apollo/client';
import { ApolloProvider } from '@apollo/client/react'; // Pull directly from the react folder
import { setContext } from '@apollo/client/link/context';
import { useAuth0 } from '@auth0/auth0-react';

// Auth state mirrored for the link below, which lives outside React. The client
// is built exactly once: rebuilding it on every auth change threw away the
// cache and orphaned in-flight queries.
//
// canFetchToken matters as much as getToken. Asking the SDK for a token while
// nobody is signed in (or while it is still processing the login redirect)
// makes it try the hidden-iframe check, which fails with login_required when
// the browser blocks third-party cookies. On that error the SDK wipes its
// whole token cache, including a token the login just stored, so the very
// next authenticated request went out without a bearer token.
const auth = { getToken: null, canFetchToken: false, login: null };

// Resolves once Auth0 has worked out whether someone is signed in. Every
// request waits for it. Without the wait, queries that fire on page load (the
// recipe list, a recipe page, the home page's warm-up) went out before the
// session was restored, so the API answered as if for a stranger and
// likedByMe was cached as false on recipes the visitor had already liked.
// Pressing Like then changed nothing on the server (the like already
// existed, so the count stayed put) and pressing it again took a like away.
// Anonymous visitors barely notice the wait: with no session there is nothing
// for Auth0 to restore. The timeout is a backstop so a stalled SDK cannot
// keep the whole site from loading; past it, requests go out as before.
const AUTH_SETTLE_TIMEOUT_MS = 8000;
let markAuthSettled;
const authSettled = Promise.race([
  new Promise((resolve) => { markAuthSettled = resolve; }),
  new Promise((resolve) => setTimeout(resolve, AUTH_SETTLE_TIMEOUT_MS)),
]);

// Errors that mean "the stored session cannot produce a token without the
// user going through Auth0 again": the session cookie is gone, consent is
// needed (always the case on localhost), or the cached tokens predate the
// current scope so there is no refresh token to use. The SDK still reports a
// user from its cache in these cases, so the UI looks signed in. The only
// sensible recovery is a fresh interactive login.
const NEEDS_LOGIN = new Set([
  'login_required',
  'consent_required',
  'interaction_required',
  'missing_refresh_token',
  'invalid_grant',
]);
let redirectingToLogin = false;

const httpLink = createHttpLink({
  uri: import.meta.env.VITE_GRAPHQL_URI || 'http://localhost:4000/graphql',
});

const authLink = setContext(async (_, { headers }) => {
  await authSettled;
  if (!auth.canFetchToken || !auth.getToken) return { headers };
  try {
    const token = await auth.getToken();
    return {
      headers: {
        ...headers,
        authorization: token ? `Bearer ${token}` : '',
      },
    };
  } catch (e) {
    if (NEEDS_LOGIN.has(e?.error) && auth.login && !redirectingToLogin) {
      redirectingToLogin = true;
      console.warn(`Auth0 session needs a new login (${e.error}); redirecting.`);
      auth.login({
        appState: { returnTo: window.location.pathname + window.location.search },
      });
      return { headers };
    }
    // Signed in according to Auth0, but no token could be produced. Surface
    // it: a silent fallback here shows up as a confusing "must be logged in"
    // from the API with nothing in the console.
    console.warn('Could not get an access token; sending request anonymously.', e);
    return { headers };
  }
});

const client = new ApolloClient({
  link: authLink.concat(httpLink),
  cache: new InMemoryCache(),
});

const ApolloWrapper = ({ children }) => {
  const { getAccessTokenSilently, loginWithRedirect, isAuthenticated, isLoading } = useAuth0();

  // Layout effect, not a plain effect: a child's useEffect (where Apollo
  // subscribes and fires the request) runs before a parent's useEffect, but
  // after every layout effect. This guarantees the flags are current before
  // any query in the tree goes out.
  useLayoutEffect(() => {
    auth.getToken = getAccessTokenSilently;
    auth.login = loginWithRedirect;
    auth.canFetchToken = !isLoading && isAuthenticated;
    if (!isLoading) markAuthSettled();
  }, [getAccessTokenSilently, loginWithRedirect, isAuthenticated, isLoading]);

  return <ApolloProvider client={client}>{children}</ApolloProvider>;
};
export default ApolloWrapper;
