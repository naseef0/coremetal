const PATHS = {
  arrow: <path d="M2 10h15M11 4l6 6-6 6" />,
  tick: <path d="m3 11 5 5L18 4" />,
  search: <path d="M9 15.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM14 14l5 5" />,
  // An order list, because the enquiry cart holds a list and no prices
  cart: <path d="M4 2.5h12v15H4zM7 7h6M7 10h6M7 13h3" />,
  menu: <path d="M1.5 5h17M1.5 10h17M1.5 15h17" />,
  close: <path d="m3 3 14 14M17 3 3 17" />,
  chevron: <path d="m4 7 6 6 6-6" />,
  phone: <path d="M3 2.5h4l1.7 4.3-2.2 1.6a11 11 0 0 0 5.1 5.1l1.6-2.2 4.3 1.7v4C9.6 17.5 2.5 10.400 3 2.500Z" />,
  chat: <path d="M2.500 17.500 3.700 13.800A7.500 7.500 0 1 1 6.500 16.500ZM7 8h6M7 11h4" />,
} as const;
export type IconName = keyof typeof PATHS;

const Icon = ({ name, className = "size-5" }: { name: IconName; className?: string }) => (
  <svg aria-hidden="true" viewBox="0 0 20 20" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" stroke-width="2">
    {PATHS[name]}
  </svg>
);
export default Icon;

/** Opens to a minus inside an open <details>. */
export const Plus = ({ className = "size-5" }: { className?: string }) => (
  <svg aria-hidden="true" viewBox="0 0 20 20" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" stroke-width="2">
    <path d="M2 10h16" />
    <path className="plus-bar" d="M10 2v16" />
  </svg>
);
