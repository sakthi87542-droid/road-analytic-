import React, { useEffect, useRef, useState } from 'react';

export default function AnimatedCounter({ value, duration = 700, className = '' }) {
  const [display, setDisplay] = useState(0);
  const elRef = useRef(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    const target = Number(value) || 0;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reduced || hasAnimated.current) {
      setDisplay(target);
      return;
    }

    let frameId;
    let observer;

    const runAnimation = () => {
      hasAnimated.current = true;
      const start = performance.now();
      const step = (now) => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplay(Math.round(eased * target));
        if (progress < 1) frameId = requestAnimationFrame(step);
      };
      frameId = requestAnimationFrame(step);
    };

    if (typeof IntersectionObserver !== 'undefined' && elRef.current) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            runAnimation();
            observer.disconnect();
          }
        },
        { threshold: 0.2 }
      );
      observer.observe(elRef.current);
    } else {
      runAnimation();
    }

    return () => {
      if (frameId) cancelAnimationFrame(frameId);
      if (observer) observer.disconnect();
    };
  }, [value, duration]);

  return (
    <span ref={elRef} className={className}>
      {display.toLocaleString('en-IN')}
    </span>
  );
}
