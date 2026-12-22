import type { PointerEvent } from 'react';

/** True only when the mouse itself moved, not when the page or an animation slid something under a resting cursor */
export const movedByHand = (e: PointerEvent) => e.pointerType === 'mouse' && (e.movementX !== 0 || e.movementY !== 0);
