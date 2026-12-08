import { useEffect } from "react";
import { useAuth0 } from "@auth0/auth0-react";
import { NavLink, useLocation } from "react-router-dom";
import { useWallPaused, useWallShown, setWallPaused } from "../wallMotion";
import { PROFILE_ENABLED, WHAT_CAN_I_MAKE_ENABLED } from "../features";
import { SwapLabel } from "./Icons";

//Layout, left to right: pause button (home page only) | the cookingwtristan
//wordmark (home) | Daily message | What can I make? | Profile. The pause button stops and
//restarts the home page's drifting photo wall; it is the keyboard- and
//touch-reachable control for that motion, so it only appears where the wall
//is. Recipes and About are reached from the home page panel.
//The last button is Log in or Log out. The Profile button that used to sit
//there for signed-in users is switched off in src/features.js (the profile
//page still exists at /profile); with it back on, signed-in users get
//Profile there again and log out from the profile page.
//"What can I make?" needs a login too; the route handles that. It is
//switched off in src/features.js for now, so the button is not shown.

const SparkleIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-4 w-4"
    aria-hidden="true"
  >
    <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const PauseIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden="true">
    <rect x="6" y="5" width="4" height="14" rx="1" />
    <rect x="14" y="5" width="4" height="14" rx="1" />
  </svg>
);

const PlayIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden="true">
    <path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5Z" />
  </svg>
);

const HomeIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-4 w-4"
    aria-hidden="true"
  >
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5 9v11a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9" />
  </svg>
);

//A dark disc with a tilted ring: the black hole on the daily message page.
const BlackHoleIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-4 w-4" aria-hidden="true">
    <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />
    <ellipse cx="12" cy="12" rx="10" ry="3.6" transform="rotate(-20 12 12)" />
  </svg>
);

const PersonIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-4 w-4"
    aria-hidden="true"
  >
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
  </svg>
);

//White pill on the black bar, shared by the wordmark and Profile / Log in:
//black text, plum with white text on hover. On the profile page itself it
//gets a ring so the current page is still identifiable.
const pillClass = ({ isActive }) =>
  `btn btn-solid btn-swap ${isActive ? "ring-2 ring-white/50 ring-offset-2 ring-offset-black" : ""}`;

//Outlined pill for the secondary destination; filled while on that page.
const secondaryClass = ({ isActive }) =>
  `btn ${isActive ? "btn-primary" : "btn-secondary"}`;

const Navigation = () => {
  const { isAuthenticated, isLoading, loginWithRedirect, logout: auth0Logout, error } = useAuth0();

  //A failed login redirect (bad state, refused token exchange, misconfigured
  //tenant) is only reported through this value. Keep it visible in the
  //console so a silent failure can still be diagnosed.
  useEffect(() => {
    if (error) console.error("Auth0 login failed:", error);
  }, [error]);

  const { pathname } = useLocation();
  //The pause button belongs to the photo wall, so it is only there when the
  //wall is: on the home page, on screens wide enough to show it.
  const onHome = useWallShown() && pathname === "/";
  const wallPaused = useWallPaused();
  const motionLabel = wallPaused ? "Play background motion" : "Pause background motion";

  //Logging in returns to the page the visitor was on (or to the profile when
  //the Profile button is what they pressed). Logging out lands on the home
  //page, the same as the button on the profile page.
  const login = () =>
    loginWithRedirect({ appState: { returnTo: PROFILE_ENABLED ? "/profile" : pathname } });
  const logout = () =>
    auth0Logout({ logoutParams: { returnTo: window.location.origin } });

  return (
    <header className="sticky top-0 z-10 border-b border-white/10 bg-black">
      <nav
        className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3"
        aria-label="Main"
      >
        <div className="flex items-center gap-2">
          {onHome && (
            <button
              type="button"
              onClick={() => setWallPaused(!wallPaused)}
              className="btn btn-solid self-stretch px-2.5"
              aria-label={motionLabel}
              title={motionLabel}
            >
              {wallPaused ? <PlayIcon /> : <PauseIcon />}
            </button>
          )}
          <NavLink
            to="/"
            end
            className="btn btn-solid btn-swap font-display text-base leading-5"
          >
            <SwapLabel icon={<HomeIcon />}>cookingwtristan</SwapLabel>
          </NavLink>
          <NavLink to="/daily-message" className={pillClass} aria-label="Daily message">
            <SwapLabel icon={<BlackHoleIcon />} labelClassName="hidden sm:inline">Daily message</SwapLabel>
          </NavLink>
        </div>

        <div className="flex items-center gap-2">
          {WHAT_CAN_I_MAKE_ENABLED && (
            <NavLink to="/what-can-i-make" className={secondaryClass} aria-label="What can I make?">
              <SparkleIcon />
              <span className="hidden sm:inline">What can I make?</span>
            </NavLink>
          )}
          {isAuthenticated && PROFILE_ENABLED ? (
            <NavLink to="/profile" className={pillClass}>
              <PersonIcon />
              Profile
            </NavLink>
          ) : isAuthenticated ? (
            <button type="button" onClick={logout} className="btn btn-solid btn-swap">
              <SwapLabel icon={<PersonIcon />}>Log out</SwapLabel>
            </button>
          ) : (
            <button
              type="button"
              onClick={login}
              disabled={isLoading}
              className="btn btn-solid btn-swap"
            >
              <SwapLabel icon={<PersonIcon />}>Log in</SwapLabel>
            </button>
          )}
        </div>
      </nav>
    </header>
  );
};
export default Navigation;
