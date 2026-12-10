// Line icons for the interface. Drawn on a 24 x 24 grid with a 1.75 stroke, round ends and joins.
// They take their colour from the text colour (currentColor) and are decorative: the text next to
// an icon says the same thing. An icon alone needs an aria-label on its button, never on the icon.
//
// Size comes from CSS (.icon, or the component that holds it). Pass className to add classes.
// The generator for the static mockups reads the elements between <Icon> tags, so keep them to
// plain path / circle / rect / line with numeric attributes.

function Icon({ className = '', children, ...rest }) {
  return (
    <svg
      className={`icon ${className}`.trim()}
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

// Navigation
export const IconCalendar = (props) => (
  <Icon {...props}>
    <rect className="icon-fill" x="3.5" y="5" width="17" height="15.5" rx="3.2" />
    <path d="M3.5 10h17M8 3.5v3M16 3.5v3" />
  </Icon>
);

export const IconTeam = (props) => (
  <Icon {...props}>
    <circle className="icon-fill" cx="9" cy="8.8" r="3.3" />
    <path d="M3.2 19.2c.6-3.1 2.8-4.8 5.8-4.8s5.2 1.7 5.8 4.8" />
    <path d="M15.6 5.7a3 3 0 0 1 0 5.8M17.4 14.7c1.8.5 3 2 3.4 4.2" />
  </Icon>
);

export const IconPeople = (props) => (
  <Icon {...props}>
    <rect className="icon-fill" x="3" y="5" width="18" height="14" rx="3.2" />
    <circle cx="8.5" cy="10.6" r="1.9" />
    <path d="M5.6 15.6c.5-1.3 1.6-1.9 2.9-1.9s2.4.6 2.9 1.9M14 10h4M14 13.5h3" />
  </Icon>
);

export const IconAccount = (props) => (
  <Icon {...props}>
    <circle className="icon-fill" cx="12" cy="12" r="8.8" />
    <circle cx="12" cy="10" r="2.9" />
    <path d="M6.3 18.2c1.2-2.1 3.3-3.2 5.7-3.2s4.5 1.1 5.7 3.2" />
  </Icon>
);

// Movement
export const IconChevronLeft = (props) => (
  <Icon {...props}><path d="M14.5 5.5 8 12l6.5 6.5" /></Icon>
);

export const IconChevronRight = (props) => (
  <Icon {...props}><path d="M9.5 5.5 16 12l-6.5 6.5" /></Icon>
);

export const IconArrowRight = (props) => (
  <Icon {...props}><path d="M5 12h14M13 6l6 6-6 6" /></Icon>
);

// Actions
export const IconPlus = (props) => (
  <Icon {...props}><path d="M12 5.5v13M5.5 12h13" /></Icon>
);

export const IconCheck = (props) => (
  <Icon {...props}><path d="M5 12.5l4.5 4.5L19 7.5" /></Icon>
);

export const IconClose = (props) => (
  <Icon {...props}><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" /></Icon>
);

export const IconPrint = (props) => (
  <Icon {...props}>
    <path d="M7.5 9V4.5h9V9" />
    <path d="M7.5 17H6a2.5 2.5 0 0 1-2.5-2.5v-3A2.5 2.5 0 0 1 6 9h12a2.5 2.5 0 0 1 2.5 2.5v3A2.5 2.5 0 0 1 18 17h-1.5" />
    <rect x="7.5" y="13.5" width="9" height="6" rx="1" />
  </Icon>
);

export const IconHistory = (props) => (
  <Icon {...props}>
    <path d="M4.5 12a7.5 7.5 0 1 0 2.3-5.4L4.5 8.8" />
    <path d="M4.5 4.5v4.3h4.3M12 8v4.2l3 1.8" />
  </Icon>
);

export const IconCalendarPlus = (props) => (
  <Icon {...props}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="3.2" />
    <path d="M3.5 10h17M8 3.5v3M16 3.5v3M12 12.8v5M9.5 15.3h5" />
  </Icon>
);

export const IconTrash = (props) => (
  <Icon {...props}>
    <path d="M4.5 7h15M9.5 7V5.5A1.5 1.5 0 0 1 11 4h2a1.5 1.5 0 0 1 1.5 1.5V7" />
    <path d="M6.5 7l.8 11a2 2 0 0 0 2 1.9h5.4a2 2 0 0 0 2-1.9l.8-11M10 11v5M14 11v5" />
  </Icon>
);

export const IconLogout = (props) => (
  <Icon {...props}>
    <path d="M14 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H14M10 12h10M16.5 8.5 20 12l-3.5 3.5" />
  </Icon>
);

export const IconLock = (props) => (
  <Icon {...props}>
    <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
  </Icon>
);

export const IconEye = (props) => (
  <Icon {...props}>
    <path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="2.8" />
  </Icon>
);

// Day states: each has one colour and one meaning.
export const IconVacation = (props) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="3.8" />
    <path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M6 18l1.4-1.4M16.6 7.4 18 6" />
  </Icon>
);

export const IconSick = (props) => (
  <Icon {...props}>
    <path d="M10 13.8V5.5a2 2 0 0 1 4 0v8.3a4 4 0 1 1-4 0z" />
    <path d="M12 10v6.4" />
  </Icon>
);

export const IconHoliday = (props) => (
  <Icon {...props}>
    <path d="M12 3.8l2.5 5.2 5.6.8-4.1 4 1 5.6-5-2.7-5 2.7 1-5.6-4.1-4 5.6-.8z" />
  </Icon>
);

export const IconMissing = (props) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="8.8" />
    <path d="M12 7.6v5.2M12 16.3v.1" />
  </Icon>
);

export const IconInfo = (props) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="8.8" />
    <path d="M12 11v5.4M12 7.7v.1" />
  </Icon>
);

export const IconOffline = (props) => (
  <Icon {...props}>
    <path d="M3 9.2a13 13 0 0 1 4.2-2.6M21 9.2a13 13 0 0 0-8-3.1M6.2 12.6a8 8 0 0 1 2.6-1.6M17.8 12.6a8 8 0 0 0-3-1.8M9.5 16a4 4 0 0 1 5 0M12 19.2v.1M4 4l16 16" />
  </Icon>
);

export const IconClock = (props) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="8.8" />
    <path d="M12 7.5V12l3 2" />
  </Icon>
);

// The brand mark: a sun rising over a line. The only place with its own colour (set in CSS).
export const IconSun = (props) => (
  <Icon {...props}>
    <path d="M7 16a5 5 0 0 1 10 0M3.5 16h17M7 19.5h10M12 5.5v2.2M5.7 9.2l1.6 1.6M18.3 9.2l-1.6 1.6" />
  </Icon>
);
