import type { ReactNode } from 'react';
import styles from './icon.module.css';

const shapes = {
  arrow: <path d="M5 19 19 5M5 5h14v14" />,
  back: <path d="M21 12H3M10 5l-7 7 7 7" />,
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M7.5 3v4m9-4v4M3 10h18M8 14h.2m3.8 0h.2m3.8 0h.2M8 17.5h.2m3.8 0h.2" />
    </>
  ),
  down: <path d="M12 2v19M5 14l7 7 7-7" />,
  download: <path d="M12 2v17M6 13l6 6 6-6M4 22h16" />,
  instagram: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.25" />
      <circle cx="17.4" cy="6.8" r="0.6" />
    </>
  ),
  mail: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </>
  ),
  pin: (
    <>
      <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.8" />
    </>
  ),
  tel: <path d="M4 3h4l2 5-2 2c1 3 3 5 6 6l2-2 5 2v4c0 3-8 1-13-4S1 3 4 3Z" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof shapes;

/** One of the site's line drawings. It is decoration: the text beside it says what it means. */
export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg className={className ? `${styles.icon} ${className}` : styles.icon} viewBox="0 0 24 24" aria-hidden="true">
      {shapes[name]}
    </svg>
  );
}
