import { Suspense, lazy, useEffect, useRef } from 'react';
import { Routes, Route, Outlet, Navigate, useParams, useLocation, useNavigationType } from 'react-router-dom';
import { withAuthenticationRequired } from '@auth0/auth0-react';
import NavBar from './components/Navigation';
import Landing from './pages/Landing';
import Recipes from './pages/Recipes';
import Recipe from './pages/Recipe';
import Profile from './pages/Profile';
import PublicProfile from './pages/PublicProfile';
import WhatCanIMake from './pages/WhatCanIMake';
import About from './pages/About';
import CreateRecipe from './pages/CreateRecipe.jsx';
import EditRecipe from './pages/EditRecipe.jsx';
import { useMe } from './hooks/useMe';
import { PROFILE_ENABLED, WHAT_CAN_I_MAKE_ENABLED } from './features';

//Posting and editing need a login, nothing more. Who may edit a given recipe
//is decided per recipe: EditRecipe checks canManage once it has loaded the
//recipe, and the server enforces the same rule on save.
//withAuthenticationRequired's default returnTo is the current path, which
//keeps the slug in the edit URL across the login round-trip.
const ProtectedCreateRecipe = withAuthenticationRequired(CreateRecipe);
const ProtectedEditRecipe = withAuthenticationRequired(EditRecipe);
const ProtectedProfile = withAuthenticationRequired(Profile);
//Loaded on demand: the page brings a WebGL drawing with it that no other
//page needs.
const DailyMessage = lazy(() => import('./pages/DailyMessage'));
//Every check costs a model call, so the page is for signed-in users.
const ProtectedWhatCanIMake = withAuthenticationRequired(WhatCanIMake);

//The admin-only paths from before sharing. Old bookmarks and links still land
//somewhere useful.
const LegacyEditRedirect = () => {
  const { slug } = useParams();
  return <Navigate to={`/recipes/${slug}/edit`} replace />;
};

//Most pages sit in a centered column on the black page. The landing and
//recipe pages opt out and paint their own full-bleed backgrounds.
const Contained = () => (
  <div className="mx-auto w-full max-w-7xl p-6">
    <Outlet />
  </div>
);

//Going to another page moves keyboard focus to the main region, so a
//keyboard or screen-reader user starts at the new page's content instead of
//being left on the link they pressed (or nowhere, when that link is gone).
//Redirects and in-place address changes (the edit form after a rename) are
//left alone: the visitor has not gone anywhere.
const useFocusMainOnNavigate = () => {
  const { pathname } = useLocation();
  const type = useNavigationType();
  const mainRef = useRef(null);
  const previous = useRef(pathname);
  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    if (type !== 'REPLACE') mainRef.current?.focus({ preventScroll: true });
  }, [pathname, type]);
  return mainRef;
};

//The profile page and "What can I make?" are behind switches in
//src/features.js; while one is off its address goes to the home page.
const App = () => {
  //Warms the Apollo cache once the session is known, so Profile and the
  //per-recipe edit controls all render from cache.
  useMe();
  const mainRef = useFocusMainOnNavigate();

  return(
    <div className="flex min-h-screen flex-col bg-black text-white">
      <a href="#main" className="skip-link btn btn-solid">Skip to content</a>
      <NavBar />
      <main id="main" ref={mainRef} tabIndex={-1} className="flex flex-1 flex-col">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route element={<Contained />}>
            <Route path="/recipes" element={<Recipes />} />
            <Route path="/recipes/new" element={<ProtectedCreateRecipe />} />
            <Route path="/recipes/:slug/edit" element={<ProtectedEditRecipe />} />
            <Route path="/profile" element={PROFILE_ENABLED ? <ProtectedProfile /> : <Navigate to="/" replace />} />
            <Route path="/u/:username" element={<PublicProfile />} />
            <Route path="/what-can-i-make" element={WHAT_CAN_I_MAKE_ENABLED ? <ProtectedWhatCanIMake /> : <Navigate to="/" replace />} />
            <Route path="/about" element={<About />} />
            <Route path="/daily-message" element={<Suspense fallback={null}><DailyMessage /></Suspense>} />
            <Route path="/admin/createRecipe" element={<Navigate to="/recipes/new" replace />} />
            <Route path="/admin/editRecipe/:slug" element={<LegacyEditRedirect />} />
          </Route>
          <Route path="/recipes/:slug" element={<Recipe />} />
        </Routes>
      </main>
    </div>
  );
};
export default App;
