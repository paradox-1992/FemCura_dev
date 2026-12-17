/**
 * Enables touch-like click-and-drag scrolling (up/down and left/right) when
 * testing the mobile-first app with a desktop mouse, while leaving native
 * touch scrolling on Android/iOS devices completely untouched.
 */
function findScrollableAncestor(
  start: HTMLElement | null,
  axis: 'x' | 'y',
): HTMLElement | null {
  let el: HTMLElement | null = start;
  while (el && el !== document.body && el !== document.documentElement) {
    const style = window.getComputedStyle(el);
    if (axis === 'x') {
      const canScrollX =
        (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
        el.scrollWidth > el.clientWidth + 2;
      if (canScrollX) return el;
    } else {
      const canScrollY =
        (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
        el.scrollHeight > el.clientHeight + 2;
      if (canScrollY) return el;
    }
    el = el.parentElement;
  }
  return axis === 'y' ? (document.scrollingElement as HTMLElement | null) : null;
}

export function initTouchDragScroll(): () => void {
  let isPointerDown = false;
  let hasDragged = false;
  let startX = 0;
  let startY = 0;
  let startScrollLeft = 0;
  let startScrollTop = 0;
  let targetX: HTMLElement | null = null;
  let targetY: HTMLElement | null = null;
  let lockedAxis: 'x' | 'y' | null = null;
  let suppressNextClick = false;

  const DRAG_THRESHOLD = 6;

  function isInteractiveInput(el: HTMLElement | null): boolean {
    if (!el) return false;
    return Boolean(el.closest('input, textarea, select, option, [contenteditable="true"]'));
  }

  function onMouseDown(e: MouseEvent) {
    if (e.button !== 0) return; // Left mouse button only
    const target = e.target as HTMLElement | null;
    if (isInteractiveInput(target)) return;

    isPointerDown = true;
    hasDragged = false;
    lockedAxis = null;
    startX = e.clientX;
    startY = e.clientY;

    targetX = findScrollableAncestor(target, 'x');
    targetY = findScrollableAncestor(target, 'y');

    startScrollLeft = targetX ? targetX.scrollLeft : 0;
    startScrollTop = targetY ? targetY.scrollTop : window.scrollY;
  }

  function onMouseMove(e: MouseEvent) {
    if (!isPointerDown) return;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (!hasDragged) {
      if (Math.abs(dx) < DRAG_THRESHOLD && Math.abs(dy) < DRAG_THRESHOLD) {
        return;
      }
      // Decide dominant swipe direction
      if (Math.abs(dx) > Math.abs(dy) && targetX) {
        lockedAxis = 'x';
      } else if (targetY) {
        lockedAxis = 'y';
      } else if (targetX) {
        lockedAxis = 'x';
      } else {
        return;
      }
      hasDragged = true;
      document.documentElement.classList.add('is-dragging-scroll');
    }

    e.preventDefault();

    if (lockedAxis === 'x' && targetX) {
      targetX.scrollLeft = startScrollLeft - dx;
    } else if (lockedAxis === 'y' && targetY) {
      if (targetY === document.scrollingElement) {
        window.scrollTo({ top: startScrollTop - dy, behavior: 'auto' });
      } else {
        targetY.scrollTop = startScrollTop - dy;
      }
    }
  }

  function finishDrag() {
    if (!isPointerDown) return;
    isPointerDown = false;
    if (hasDragged) {
      suppressNextClick = true;
      document.documentElement.classList.remove('is-dragging-scroll');
      window.setTimeout(() => {
        suppressNextClick = false;
      }, 60);
    }
    hasDragged = false;
    lockedAxis = null;
    targetX = null;
    targetY = null;
  }

  function onClickCapture(e: MouseEvent) {
    if (suppressNextClick) {
      e.preventDefault();
      e.stopPropagation();
      suppressNextClick = false;
    }
  }

  window.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mousemove', onMouseMove, { passive: false });
  window.addEventListener('mouseup', finishDrag);
  window.addEventListener('mouseleave', finishDrag);
  window.addEventListener('click', onClickCapture, true);

  return () => {
    window.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', finishDrag);
    window.removeEventListener('mouseleave', finishDrag);
    window.removeEventListener('click', onClickCapture, true);
    document.documentElement.classList.remove('is-dragging-scroll');
  };
}
