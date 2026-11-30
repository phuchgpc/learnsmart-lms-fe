import {useEffect, useEffectEvent, type RefObject} from 'react';
import {FIELD_ORDER} from '../config/templateOptions';
import type {CertificateFieldKey} from '../model/types';

/** Positions snap to half a percent, like the sliders. */
const snap = (value: number) => Math.min(100, Math.max(0, Math.round(value * 2) / 2));

const isFieldKey = (value: string | undefined): value is CertificateFieldKey =>
  FIELD_ORDER.includes(value as CertificateFieldKey);

export interface FieldDragOptions {
  isEnabled: boolean;
  /** Current position of a field, in percent of the page. */
  positionOf: (key: CertificateFieldKey) => {x: number; y: number};
  onMove: (key: CertificateFieldKey, x: number, y: number) => void;
}

/**
 * Drag the certificate's fields (elements marked `data-field`) inside the SVG preview. The
 * grab point keeps its offset, so a field does not jump under the pointer. Pointer only:
 * keyboard and screen-reader users move fields with the sliders next to the preview.
 */
export function useFieldDrag(
  svgRef: RefObject<SVGSVGElement | null>,
  {isEnabled, positionOf, onMove}: FieldDragOptions,
) {
  const readPosition = useEffectEvent(positionOf);
  const move = useEffectEvent(onMove);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !isEnabled) return;
    let drag: {key: CertificateFieldKey; pointerId: number; dx: number; dy: number} | null = null;

    /** Pointer position in percent of the page (the SVG's viewBox). */
    const pointAt = (event: PointerEvent) => {
      const matrix = svg.getScreenCTM();
      if (!matrix) return null;
      const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
      const {width, height} = svg.viewBox.baseVal;
      return {x: (point.x / width) * 100, y: (point.y / height) * 100};
    };

    const onDown = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target.closest('[data-field]') : null;
      const key = target instanceof SVGElement ? target.dataset.field : undefined;
      const at = pointAt(event);
      if (!isFieldKey(key) || !at) return;
      const position = readPosition(key);
      drag = {key, pointerId: event.pointerId, dx: position.x - at.x, dy: position.y - at.y};
      svg.setPointerCapture(event.pointerId);
      event.preventDefault();
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      const at = pointAt(event);
      if (at) move(drag.key, snap(at.x + drag.dx), snap(at.y + drag.dy));
    };
    const onUp = (event: PointerEvent) => {
      if (drag?.pointerId !== event.pointerId) return;
      drag = null;
      if (svg.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
    };

    svg.addEventListener('pointerdown', onDown);
    svg.addEventListener('pointermove', onPointerMove);
    svg.addEventListener('pointerup', onUp);
    svg.addEventListener('pointercancel', onUp);
    return () => {
      svg.removeEventListener('pointerdown', onDown);
      svg.removeEventListener('pointermove', onPointerMove);
      svg.removeEventListener('pointerup', onUp);
      svg.removeEventListener('pointercancel', onUp);
    };
  }, [svgRef, isEnabled]);
}
