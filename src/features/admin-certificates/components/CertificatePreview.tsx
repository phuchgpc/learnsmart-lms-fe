import {useId, useRef} from 'react';
import {cn} from '@/lib/cn';
import {FIELD_ORDER, isFieldShown, TEXT_ANCHOR, TEXT_FILL_CLASS} from '../config/templateOptions';
import {useFieldDrag} from '../hooks/useFieldDrag';
import type {TemplateFormValues} from '../model/schemas';
import {PAGE_POINTS, type CertificateFieldKey, type PageOrientation} from '../model/types';

export interface CertificatePreviewProps {
  backgroundUrl: string;
  orientation: PageOrientation;
  fields: TemplateFormValues;
  /** Sample text of each field. */
  texts: Record<CertificateFieldKey, string>;
  /** Accessible name of the preview. */
  label: string;
  /** Lets the fields be dragged (percent positions); without it the preview is read-only. */
  onMove?: (key: CertificateFieldKey, x: number, y: number) => void;
}

/**
 * The certificate as printed, in PDF points (A4): background, then each field at its anchor
 * with the same alignment, size and middle line as the PDF. Orange dots mark the anchors.
 */
export function CertificatePreview({
  backgroundUrl,
  orientation,
  fields,
  texts,
  label,
  onMove,
}: CertificatePreviewProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const titleId = useId();
  const page = PAGE_POINTS[orientation];
  useFieldDrag(svgRef, {
    isEnabled: onMove !== undefined,
    positionOf: key => fields[key],
    onMove: (key, x, y) => onMove?.(key, x, y),
  });

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${page.width} ${page.height}`}
      role="img"
      aria-labelledby={titleId}
      className="block h-auto w-full touch-none rounded-md border border-border bg-white select-none"
    >
      <title id={titleId}>{label}</title>
      <image
        href={backgroundUrl}
        width={page.width}
        height={page.height}
        preserveAspectRatio="none"
      />
      {FIELD_ORDER.filter(key => isFieldShown(fields, key)).map(key => {
        const field = fields[key];
        const x = (field.x / 100) * page.width;
        const y = (field.y / 100) * page.height;
        return (
          <g key={key} data-field={key} className={onMove ? 'cursor-move' : undefined}>
            <text
              x={x}
              y={y}
              fontSize={field.font_size}
              textAnchor={TEXT_ANCHOR[field.align]}
              dominantBaseline="central"
              className={cn(
                TEXT_FILL_CLASS[field.color],
                field.is_bold ? 'font-bold' : 'font-normal',
              )}
            >
              {texts[key]}
            </text>
            {onMove && (
              <circle
                cx={x}
                cy={y}
                r={3.5}
                strokeWidth={1.5}
                className="fill-ls-orange stroke-white"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
