import { useEffect, useRef, useState } from 'react';

const useStickyTableHeader = (deps = []) => {
  const wrapperRef = useRef(null);
  const tableRef = useRef(null);
  const theadRef = useRef(null);
  const [needsScrollX, setNeedsScrollX] = useState(false);
  const [isStuck, setIsStuck] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const wrapperEl = wrapperRef.current;
    const tableEl = tableRef.current;
    const theadEl = theadRef.current;
    if (!wrapperEl || !tableEl || !theadEl) return undefined;

    const checkOverflow = () => {
      const overflowing = tableEl.scrollWidth > wrapperEl.clientWidth + 1;
      setNeedsScrollX((prev) => (prev === overflowing ? prev : overflowing));
    };

    const syncScroll = () => {
      const tableRect = tableEl.getBoundingClientRect();
      const theadH = theadEl.offsetHeight || 44;
      const stuck = tableRect.top < -1 && tableRect.bottom > theadH;
      setIsStuck((prev) => (prev === stuck ? prev : stuck));

      if (tableEl.scrollWidth > wrapperEl.clientWidth + 1) {
        if (tableRect.top < 0 && tableRect.height > theadH) {
          const offsetY = Math.min(-tableRect.top, tableRect.height - theadH);
          theadEl.style.transform = `translate3d(0, ${offsetY}px, 0)`;
        } else {
          theadEl.style.transform = '';
        }
      } else {
        theadEl.style.transform = '';
      }
    };

    const handleResize = () => {
      checkOverflow();
      syncScroll();
    };

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(wrapperEl);
      resizeObserver.observe(tableEl);
    }

    checkOverflow();
    syncScroll();

    window.addEventListener('scroll', syncScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      window.removeEventListener('scroll', syncScroll);
      window.removeEventListener('resize', handleResize);
      if (resizeObserver) resizeObserver.disconnect();
      theadEl.style.transform = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { wrapperRef, tableRef, theadRef, needsScrollX, isStuck };
};

export default useStickyTableHeader;
