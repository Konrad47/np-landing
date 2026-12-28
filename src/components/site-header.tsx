'use client';

import { useEffect, useRef, useState } from 'react';
import { contactLink, type NavigationLink } from '@/content/navigation';
import { Icon } from './icon';
import styles from './site-header.module.css';

/**
 * The header of every page but the privacy policy. Full: the home page, with the menu it is given, ready
 * built from the visibility map. Short: brand and "Kontakt".
 */
export function SiteHeader({ variant = 'full', menu = [] }: { variant?: 'full' | 'short'; menu?: readonly NavigationLink[] }) {
  const full = variant === 'full';
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  // `data-live` and `data-scrolled` are set on the element itself and only in the browser, so the delivered
  // HTML is the one without JavaScript: the header lies at the top of the page.
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const update = () => header.toggleAttribute('data-scrolled', window.scrollY > 24);
    header.setAttribute('data-live', '');
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('pageshow', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('pageshow', update);
    };
  }, []);

  // While the menu is open: a click anywhere but on the button, Escape and focus leaving the header close it.
  useEffect(() => {
    if (!open) return;
    const toggle = toggleRef.current;
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Node && toggle?.contains(event.target))) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      toggle?.focus();
    };
    const onFocus = (event: FocusEvent) => {
      if (!(event.target instanceof Node && headerRef.current?.contains(event.target))) setOpen(false);
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocus);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('focusin', onFocus);
    };
  }, [open]);

  return (
    <header ref={headerRef} className={styles.header}>
      <div className={styles.topbar}>
        <a className={styles.brand} href={full ? '#start' : '/'}>
          {/* A small fixed SVG: no resizing, so next/image has nothing to do. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/symbol.svg" alt="" width="44" height="44" />
          <span>Natalia Pisarek</span>
        </a>
        {full && (
          <nav id="menu" aria-label="Główne" className={styles.nav} data-open={open ? '' : undefined}>
            {menu.map((link) => (
              <a key={link.href} href={link.href}>{link.text}</a>
            ))}
          </nav>
        )}
        <a className={`button ${styles.outline}`} href={full ? '#kontakt' : contactLink.href}>
          Kontakt <Icon name="arrow" />
        </a>
        {full && (
          <button
            ref={toggleRef}
            type="button"
            className={styles.toggle}
            aria-expanded={open}
            aria-controls="menu"
            aria-label="Menu główne"
            onClick={() => setOpen((state) => !state)}
          >
            <span />
            <span />
          </button>
        )}
      </div>
    </header>
  );
}
