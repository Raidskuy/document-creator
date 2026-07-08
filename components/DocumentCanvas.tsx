'use client';

import DOMPurify from 'isomorphic-dompurify';
import {
  getPagePaddingCss,
  getPaperDimensionsPx,
  mmToPx,
  resolvePaperSize,
} from '@/lib/paperSizes';
import type { CustomPaperSize, DocumentMargins, GutterPosition } from '@/lib/types';
import { DEFAULT_PAGE_GAP_MM } from '@/lib/types';

interface PageHtml {
  html: string;
}

interface DocumentCanvasProps {
  paperSizeId: string;
  customPaper?: CustomPaperSize | null;
  margins: DocumentMargins;
  gutterMm?: number;
  gutterPosition?: GutterPosition;
  pageGapMm?: number;
  html?: string;
  pages?: PageHtml[];
  scale?: number;
  printId?: string;
  className?: string;
}

export function DocumentCanvas({
  paperSizeId,
  customPaper,
  margins,
  gutterMm = 0,
  gutterPosition = 'left',
  pageGapMm = DEFAULT_PAGE_GAP_MM,
  html,
  pages,
  scale = 1,
  printId = 'document-print-area',
  className,
}: DocumentCanvasProps) {
  const pageList: PageHtml[] =
    pages ?? (html !== undefined ? [{ html }] : [{ html: '<p></p>' }]);

  const paper = resolvePaperSize(paperSizeId, customPaper);
  const { widthPx, heightPx } = getPaperDimensionsPx(paper);
  const padding = getPagePaddingCss(margins, gutterMm, gutterPosition);
  const pageGapPx = mmToPx(pageGapMm);

  return (
    <div
      id={printId}
      className={`document-pages-stack flex flex-col items-center ${className ?? ''}`}
    >
      {pageList.map((page, i) => {
        const cleanHtml = DOMPurify.sanitize(page.html);
        const isLast = i === pageList.length - 1;

        return (
          <div
            key={i}
            className="doc-paper-wrapper"
            style={{
              width: widthPx * scale,
              height: heightPx * scale,
              position: 'relative',
              flexShrink: 0,
              marginBottom: isLast ? 0 : pageGapPx * scale,
            }}
          >
            <div
              data-paper-size={paperSizeId}
              data-page-index={i}
              className="doc-paper doc-paper-page bg-white shadow-lg"
              style={{
                width: widthPx,
                height: heightPx,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
                boxSizing: 'border-box',
                padding,
                overflow: 'hidden',
              }}
            >
              <div
                className="doc-rendered prose-doc h-full"
                dangerouslySetInnerHTML={{ __html: cleanHtml }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
