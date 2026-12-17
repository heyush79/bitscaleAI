// The hero backdrop: a dusk sky with a setting sun and layered hills, drawn in SVG.
// Purely decorative. No image files, so it loads instantly and scales to any screen.

export function HeroScene() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden bg-night">
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMaxYMax slice" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0b2226" />
            <stop offset="0.42" stopColor="#143638" />
            <stop offset="0.7" stopColor="#2b5553" />
            <stop offset="1" stopColor="#6c8778" />
          </linearGradient>
          {/* The sunset's warmth, spreading out from the sun. */}
          <radialGradient id="glow" gradientUnits="userSpaceOnUse" cx="1290" cy="580" r="640">
            <stop offset="0" stopColor="#f8d49a" stopOpacity="0.95" />
            <stop offset="0.16" stopColor="#eeae6c" stopOpacity="0.8" />
            <stop offset="0.4" stopColor="#cf6f4b" stopOpacity="0.42" />
            <stop offset="0.72" stopColor="#8f5a55" stopOpacity="0.14" />
            <stop offset="1" stopColor="#8f5a55" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff3d6" />
            <stop offset="1" stopColor="#f5c684" />
          </linearGradient>
          {/* Keeps the left side, where the headline sits, dark enough to read. */}
          <linearGradient id="shade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#0b2226" stopOpacity="0.7" />
            <stop offset="0.5" stopColor="#0b2226" stopOpacity="0.2" />
            <stop offset="0.85" stopColor="#0b2226" stopOpacity="0" />
          </linearGradient>
          {/* Far hills catch the light; near hills fall into shadow. */}
          <linearGradient id="hill-far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7d8f7c" />
            <stop offset="1" stopColor="#456a61" />
          </linearGradient>
          <linearGradient id="hill-mid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3a645b" />
            <stop offset="1" stopColor="#214842" />
          </linearGradient>
          <linearGradient id="hill-near" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1c423c" />
            <stop offset="1" stopColor="#12302c" />
          </linearGradient>
        </defs>

        <rect width="1440" height="900" fill="url(#sky)" />
        <rect width="1440" height="900" fill="url(#glow)" />

        {/* A few early stars in the darker part of the sky. */}
        <g fill="#f6eede">
          <circle cx="212" cy="118" r="1.4" opacity="0.7" />
          <circle cx="468" cy="74" r="1.1" opacity="0.5" />
          <circle cx="655" cy="172" r="1.3" opacity="0.45" />
          <circle cx="842" cy="96" r="1" opacity="0.5" />
          <circle cx="1124" cy="138" r="1.4" opacity="0.55" />
          <circle cx="1318" cy="82" r="1.1" opacity="0.6" />
          <circle cx="96" cy="262" r="1" opacity="0.4" />
          <circle cx="1236" cy="236" r="1" opacity="0.35" />
        </g>

        <circle cx="1290" cy="566" r="66" fill="url(#sun)" />

        <path d="M0 648 C 170 596 330 604 500 636 S 770 566 950 612 S 1250 566 1440 606 V900 H0 Z" fill="url(#hill-far)" />
        {/* Light spilling over the far ridge. */}
        <rect width="1440" height="900" fill="url(#glow)" opacity="0.28" />
        <path d="M0 712 C 210 660 390 730 610 700 S 930 648 1130 698 S 1350 728 1440 690 V900 H0 Z" fill="url(#hill-mid)" />
        <path d="M0 782 C 250 730 430 800 690 780 S 1050 730 1230 780 S 1390 798 1440 780 V900 H0 Z" fill="url(#hill-near)" />
        <path d="M0 846 C 300 806 530 866 810 846 S 1210 816 1440 856 V900 H0 Z" fill="#0b2226" />
        <rect width="1440" height="900" fill="url(#shade)" />
      </svg>

      {/* On narrow screens the scene crops to the sunset, so shade the top where the headline sits. */}
      <div className="absolute inset-0 bg-gradient-to-b from-night via-night/85 via-45% to-transparent lg:hidden" />
      <div className="grain absolute inset-0" />

      {/* The page's ivory rises into the scene, so the hero melts into the content below. */}
      <svg viewBox="0 0 1440 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-8 w-full sm:h-10">
        <path d="M0 22 C 320 2 640 36 960 18 S 1300 6 1440 16 V40 H0 Z" fill="#faf6ef" />
      </svg>
    </div>
  );
}
