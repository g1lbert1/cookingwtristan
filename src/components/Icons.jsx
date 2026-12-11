//The handful of line icons the pages share: one stroke weight, one size
//scale, so arrows and plus signs match wherever they appear.

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: "2",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": "true",
};

export const ArrowRightIcon = ({ className = "h-4 w-4" }) => (
  <svg {...base} className={className}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export const ArrowLeftIcon = ({ className = "h-4 w-4" }) => (
  <svg {...base} className={className}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
);

export const PlusIcon = ({ className = "h-4 w-4" }) => (
  <svg {...base} className={className}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

//Pause and play, for the buttons that stop the site's two moving pieces (the
//home page photo wall and the daily message drawing).
export const PauseIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden="true">
    <rect x="6" y="5" width="4" height="14" rx="1" />
    <rect x="14" y="5" width="4" height="14" rx="1" />
  </svg>
);

export const PlayIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden="true">
    <path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5Z" />
  </svg>
);

//What goes inside a .btn-swap button (index.css): its icon, its label, and
//an arrow waiting off the right edge. On hover the icon slides out to the
//left, the label moves into its place and the arrow slides in after it; the
//button keeps its width because the arrow takes exactly the room the icon
//gave up.
//labelClassName lets a button drop its label on small screens (icon only).
export const SwapLabel = ({ icon, children, labelClassName = "" }) => (
  <>
    <span className="swap-icon">{icon}</span>
    <span className={`swap-label ${labelClassName}`}>{children}</span>
    <ArrowRightIcon className="swap-arrow h-4 w-4" />
  </>
);
