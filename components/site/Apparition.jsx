'use client';
import { useEffect, useRef, useState } from 'react';

// Fait apparaître doucement un bloc quand il entre à l'écran
export default function Apparition({ children, delai = 0, as: Balise = 'div', className = '', ...rest }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) { setVisible(true); return undefined; }
    // Contenu visible sans JavaScript : l'animation ne s'active qu'ici
    if (el.getBoundingClientRect().top < window.innerHeight) { setVisible(true); return undefined; }
    el.classList.add('cache');
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } }, { rootMargin: '0px 0px -8% 0px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <Balise ref={ref} className={`s-apparait ${visible ? 'vu' : ''} ${className}`} style={{ transitionDelay: `${delai}ms` }} {...rest}>
      {children}
    </Balise>
  );
}
