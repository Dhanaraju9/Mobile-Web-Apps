import React, { useEffect, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Maximize2,
  Minimize2,
  PanelLeft,
  RotateCw,
  ScrollText,
  FileText,
  ZoomIn,
  ZoomOut,
  AlertCircle,
  Sun,
  Moon,
  BookOpen,
} from 'lucide-react';

// Configure local Vite-bundled PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface InAppPdfViewerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  pdfUrl?: string;
  pdfData?: Uint8Array | ArrayBuffer | null;
  fileName?: string;
}

const ZOOM_PRESETS = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0, 2.5];

interface PdfPageCanvasProps {
  pdfDoc: any;
  pageNumber: number;
  scale: number;
  rotation: number;
  readingTheme: 'light' | 'sepia' | 'dark';
  onVisible?: (pageNum: number) => void;
}

const PdfPageCanvas: React.FC<PdfPageCanvasProps> = ({
  pdfDoc,
  pageNumber,
  scale,
  rotation,
  readingTheme,
  onVisible,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const renderTaskRef = useRef<any>(null);
  const [rendering, setRendering] = useState(true);

  useEffect(() => {
    if (!onVisible || !wrapperRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.45) {
            onVisible(pageNumber);
          }
        });
      },
      { threshold: [0.45] }
    );
    observer.observe(wrapperRef.current);
    return () => observer.disconnect();
  }, [pageNumber, onVisible]);

  useEffect(() => {
    let cancelled = false;
    const renderPage = async () => {
      if (!pdfDoc || !canvasRef.current) return;
      setRendering(true);
      try {
        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {}
        }
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale, rotation });
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const task = page.render({ canvasContext: ctx, viewport });
        renderTaskRef.current = task;
        await task.promise;
        if (!cancelled) setRendering(false);
      } catch (err: any) {
        if (err?.name !== 'RenderingCancelledException') {
          console.warn(`PDF page ${pageNumber} render warning:`, err);
        }
      }
    };

    renderPage();
    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {}
      }
    };
  }, [pdfDoc, pageNumber, scale, rotation]);

  const filterClass =
    readingTheme === 'sepia'
      ? 'sepia-[0.28] contrast-[0.96] brightness-[0.98]'
      : readingTheme === 'dark'
      ? 'invert-[0.88] hue-rotate-180 contrast-[0.95]'
      : '';

  return (
    <div
      ref={wrapperRef}
      data-pdf-page={pageNumber}
      className="relative mx-auto my-3 sm:my-4 flex flex-col items-center"
    >
      <div className="relative bg-white shadow-xl rounded-md overflow-hidden border border-black/10">
        {rendering && (
          <div className="absolute inset-0 bg-white/75 flex items-center justify-center z-10 min-h-[260px] min-w-[200px]">
            <Loader2 className="w-6 h-6 text-[#074036] animate-spin" />
          </div>
        )}
        <canvas ref={canvasRef} className={`block max-w-none transition-all ${filterClass}`} />
      </div>
      <span className="mt-1.5 text-[10px] font-bold tracking-wide text-slate-400 tabular-nums">
        Page {pageNumber}
      </span>
    </div>
  );
};

interface ThumbnailItemProps {
  pdfDoc: any;
  pageNumber: number;
  isActive: boolean;
  onSelect: (pageNum: number) => void;
}

const ThumbnailItem: React.FC<ThumbnailItemProps> = ({
  pdfDoc,
  pageNumber,
  isActive,
  onSelect,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled || !canvasRef.current) return;
        const viewport = page.getViewport({ scale: 0.24 });
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        await page.render({ canvasContext: ctx, viewport }).promise;
      } catch {}
    })();
    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pageNumber]);

  return (
    <button
      type="button"
      onClick={() => onSelect(pageNumber)}
      className={`w-full p-2 rounded-xl border transition-all flex flex-col items-center gap-1.5 cursor-pointer ${
        isActive
          ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/25'
          : 'bg-white hover:bg-slate-50 border-slate-200'
      }`}
    >
      <canvas ref={canvasRef} className="rounded shadow-xs border border-slate-200 max-w-full h-auto" />
      <span className={`text-[10px] font-bold tabular-nums ${isActive ? 'text-emerald-800' : 'text-slate-600'}`}>
        Page {pageNumber}
      </span>
    </button>
  );
};

export default function InAppPdfViewer({
  isOpen,
  onClose,
  title,
  subtitle,
  pdfUrl,
  pdfData,
  fileName,
}: InAppPdfViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement | null>(null);

  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageInput, setPageInput] = useState<string>('1');
  const [scale, setScale] = useState<number>(1.15);
  const [rotation, setRotation] = useState<number>(0);
  const [viewMode, setViewMode] = useState<'continuous' | 'single'>('continuous');
  const [readingTheme, setReadingTheme] = useState<'light' | 'sepia' | 'dark'>('light');
  const [showThumbnails, setShowThumbnails] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [rawBlobUrl, setRawBlobUrl] = useState<string | null>(null);

  // Lock body scroll & Escape close
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        setCurrentPage((p) => Math.min(numPages || 1, p + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        setCurrentPage((p) => Math.max(1, p - 1));
      } else if ((e.ctrlKey || e.metaKey) && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        setScale((s) => Math.min(3, Number((s + 0.2).toFixed(2))));
      } else if ((e.ctrlKey || e.metaKey) && e.key === '-') {
        e.preventDefault();
        setScale((s) => Math.max(0.4, Number((s - 0.2).toFixed(2))));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, numPages]);

  // Fit-width calculator helper
  const fitToWidth = useCallback(async (doc?: any) => {
    const activeDoc = doc || pdfDoc;
    if (!activeDoc || !scrollAreaRef.current) return;
    try {
      const firstPage = await activeDoc.getPage(1);
      const baseViewport = firstPage.getViewport({ scale: 1, rotation });
      const availableWidth = Math.max(280, scrollAreaRef.current.clientWidth - 40);
      const computed = Math.max(0.5, Math.min(2.2, availableWidth / baseViewport.width));
      setScale(Number(computed.toFixed(2)));
    } catch {}
  }, [pdfDoc, rotation]);

  // Load PDF document
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    let loadedTask: any = null;
    let localBlobUrl: string | null = null;

    const loadPdf = async () => {
      setLoading(true);
      setErrorMsg(null);
      setPdfDoc(null);
      setNumPages(0);
      setCurrentPage(1);
      setPageInput('1');

      try {
        let bytes: Uint8Array;

        if (pdfData) {
          bytes = pdfData instanceof Uint8Array ? pdfData : new Uint8Array(pdfData);
        } else if (pdfUrl) {
          const trimmed = pdfUrl.trim();
          const fetchUrl =
            trimmed.startsWith('http://') || trimmed.startsWith('https://')
              ? `/api/proxy-pdf?url=${encodeURIComponent(trimmed)}`
              : trimmed;
          const resp = await fetch(fetchUrl);
          if (!resp.ok) {
            throw new Error(`Could not load PDF file (HTTP ${resp.status}).`);
          }
          const arrBuf = await resp.arrayBuffer();
          bytes = new Uint8Array(arrBuf);
        } else {
          throw new Error('No PDF document provided.');
        }

        if (cancelled) return;

        // Create download blob URL
        const blob = new Blob([bytes], { type: 'application/pdf' });
        localBlobUrl = URL.createObjectURL(blob);
        setRawBlobUrl(localBlobUrl);

        loadedTask = pdfjsLib.getDocument({ data: bytes.slice(0) });
        const doc = await loadedTask.promise;
        if (cancelled) {
          doc.destroy();
          return;
        }
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setLoading(false);

        // Auto fit-width nicely for mobile or desktop
        setTimeout(() => {
          if (!cancelled) fitToWidth(doc);
        }, 60);
      } catch (err: any) {
        if (!cancelled) {
          console.error('InAppPdfViewer load error:', err);
          setErrorMsg(err?.message || 'Unable to open this PDF document.');
          setLoading(false);
        }
      }
    };

    loadPdf();

    return () => {
      cancelled = true;
      if (loadedTask) {
        try {
          loadedTask.destroy();
        } catch {}
      }
      if (localBlobUrl) {
        URL.revokeObjectURL(localBlobUrl);
      }
    };
  }, [isOpen, pdfUrl, pdfData]);

  useEffect(() => {
    setPageInput(String(currentPage));
  }, [currentPage]);

  const jumpToPage = (target: number) => {
    const clamped = Math.max(1, Math.min(numPages || 1, target));
    setCurrentPage(clamped);
    setPageInput(String(clamped));
    if (viewMode === 'continuous' && scrollAreaRef.current) {
      const el = scrollAreaRef.current.querySelector(`[data-pdf-page="${clamped}"]`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  };

  const handleDownload = () => {
    const href = rawBlobUrl || pdfUrl;
    if (!href) return;
    const a = document.createElement('a');
    a.href = href;
    a.download = fileName || `${title.replace(/[^a-zA-Z0-9_-]+/g, '_')}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  if (!isOpen || typeof document === 'undefined') return null;

  const pageArray = Array.from({ length: numPages }, (_, i) => i + 1);

  return createPortal(
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={`fixed inset-0 z-[10060] w-screen h-[100dvh] flex flex-col overflow-hidden font-sans ${
        readingTheme === 'dark'
          ? 'bg-[#0F172A] text-slate-100'
          : readingTheme === 'sepia'
          ? 'bg-[#F4ECD8] text-[#2C2013]'
          : 'bg-[#ECEAE3] text-slate-900'
      }`}
    >
      {/* Top Toolbar */}
      <header className="shrink-0 bg-[#073B31] text-white border-b border-emerald-900/60 px-2.5 sm:px-4 py-2 shadow-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          {/* Left: Back + Title */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>

            <button
              type="button"
              onClick={() => setShowThumbnails((v) => !v)}
              title="Toggle Page Thumbnails"
              className={`p-1.5 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                showThumbnails
                  ? 'bg-[#E6C575] text-[#1A2A22] border-[#E6C575]'
                  : 'bg-white/10 hover:bg-white/20 text-white border-white/15'
              }`}
            >
              <PanelLeft className="w-4 h-4" />
            </button>

            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm font-bold leading-tight truncate">{title}</h2>
              {subtitle && (
                <p className="text-[10px] text-emerald-200/85 truncate hidden sm:block">{subtitle}</p>
              )}
            </div>
          </div>

          {/* Center: Zoom & Page Controls (Desktop) */}
          <div className="hidden md:flex items-center gap-1.5 bg-black/20 px-2 py-1 rounded-xl border border-white/10">
            <button
              type="button"
              onClick={() => jumpToPage(currentPage - 1)}
              disabled={currentPage <= 1}
              className="p-1 rounded-md hover:bg-white/15 disabled:opacity-35 cursor-pointer"
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                jumpToPage(parseInt(pageInput, 10) || 1);
              }}
              className="flex items-center gap-1 text-xs font-bold tabular-nums"
            >
              <input
                type="text"
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value.replace(/\D/g, ''))}
                onBlur={() => jumpToPage(parseInt(pageInput, 10) || currentPage)}
                className="w-9 text-center bg-white/15 border border-white/20 rounded px-1 py-0.5 text-xs font-bold text-white outline-none focus:border-[#E6C575]"
                aria-label="Current page number"
              />
              <span className="text-emerald-200/80">/ {numPages || '-'}</span>
            </form>

            <button
              type="button"
              onClick={() => jumpToPage(currentPage + 1)}
              disabled={currentPage >= numPages}
              className="p-1 rounded-md hover:bg-white/15 disabled:opacity-35 cursor-pointer"
              title="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="w-px h-4 bg-white/20 mx-1" />

            <button
              type="button"
              onClick={() => setScale((s) => Math.max(0.4, Number((s - 0.2).toFixed(2))))}
              className="p-1 rounded-md hover:bg-white/15 cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>

            <select
              value={
                ZOOM_PRESETS.find((z) => Math.abs(z - scale) < 0.05) ?? ''
              }
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                if (!isNaN(val)) setScale(val);
              }}
              className="bg-white/15 border border-white/20 rounded px-1.5 py-0.5 text-xs font-bold text-white outline-none cursor-pointer tabular-nums"
              aria-label="Zoom level"
            >
              <option value="" className="text-slate-900">
                {Math.round(scale * 100)}%
              </option>
              {ZOOM_PRESETS.map((z) => (
                <option key={z} value={z} className="text-slate-900">
                  {Math.round(z * 100)}%
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setScale((s) => Math.min(3, Number((s + 0.2).toFixed(2))))}
              className="p-1 rounded-md hover:bg-white/15 cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => fitToWidth()}
              className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-bold cursor-pointer whitespace-nowrap"
              title="Fit to Screen Width"
            >
              Fit Width
            </button>
          </div>

          {/* Right: Tools (Rotate, Theme, View Mode, Fullscreen, Download) */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setRotation((r) => (r + 90) % 360)}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              title="Rotate 90°"
            >
              <RotateCw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            <button
              type="button"
              onClick={() => setViewMode((m) => (m === 'continuous' ? 'single' : 'continuous'))}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              title={viewMode === 'continuous' ? 'Switch to Single Page Mode' : 'Switch to Continuous Scroll'}
            >
              {viewMode === 'continuous' ? (
                <ScrollText className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              ) : (
                <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                setReadingTheme((t) =>
                  t === 'light' ? 'sepia' : t === 'sepia' ? 'dark' : 'light'
                )
              }
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              title={`Theme: ${readingTheme} (click to cycle Light / Sepia / Night)`}
            >
              {readingTheme === 'dark' ? (
                <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300" />
              ) : readingTheme === 'sepia' ? (
                <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-200" />
              ) : (
                <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="hidden sm:flex p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              title="Toggle Fullscreen"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="px-2.5 py-1.5 rounded-lg bg-[#E6C575] hover:bg-[#D9B155] text-[#1A2A22] text-xs font-extrabold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              title="Download PDF"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Download</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area: Optional Thumbnail Rail + PDF Canvas Stage */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Thumbnail Sidebar */}
        {showThumbnails && pdfDoc && (
          <aside className="w-36 sm:w-44 shrink-0 bg-white/95 border-r border-slate-300/80 overflow-y-auto p-2.5 space-y-2 z-20">
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-500 px-1 pb-1 border-b border-slate-200">
              Pages ({numPages})
            </div>
            {pageArray.map((pNum) => (
              <ThumbnailItem
                key={pNum}
                pdfDoc={pdfDoc}
                pageNumber={pNum}
                isActive={currentPage === pNum}
                onSelect={(p) => {
                  jumpToPage(p);
                  if (window.innerWidth < 640) setShowThumbnails(false);
                }}
              />
            ))}
          </aside>
        )}

        {/* Scrollable PDF Viewer Canvas Stage */}
        <div
          ref={scrollAreaRef}
          onWheel={(e) => {
            if (e.ctrlKey) {
              e.preventDefault();
              const delta = e.deltaY < 0 ? 0.15 : -0.15;
              setScale((s) => Math.max(0.4, Math.min(3, Number((s + delta).toFixed(2)))));
            }
          }}
          className="flex-1 overflow-auto p-2 sm:p-4"
        >
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center gap-3">
              <div className="h-12 w-12 rounded-2xl bg-[#073B31]/10 flex items-center justify-center">
                <Loader2 className="w-6 h-6 text-[#073B31] animate-spin" />
              </div>
              <p className="text-xs sm:text-sm font-bold text-[#073B31]">
                Loading Magazine PDF...
              </p>
            </div>
          ) : errorMsg ? (
            <div className="h-full flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl border border-rose-200 p-6 max-w-md text-center space-y-3 shadow-sm">
                <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
                <h3 className="text-sm font-black text-slate-900">Unable to Render PDF</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{errorMsg}</p>
                {pdfUrl && (
                  <a
                    href={pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#073B31] text-white text-xs font-bold"
                  >
                    <Download className="w-3.5 h-3.5" /> Open Original PDF
                  </a>
                )}
              </div>
            </div>
          ) : pdfDoc ? (
            viewMode === 'continuous' ? (
              <div className="flex flex-col items-center pb-16">
                {pageArray.map((pageNum) => (
                  <PdfPageCanvas
                    key={`${pageNum}-${rotation}`}
                    pdfDoc={pdfDoc}
                    pageNumber={pageNum}
                    scale={scale}
                    rotation={rotation}
                    readingTheme={readingTheme}
                    onVisible={setCurrentPage}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center min-h-full pb-16">
                <PdfPageCanvas
                  key={`single-${currentPage}-${rotation}`}
                  pdfDoc={pdfDoc}
                  pageNumber={currentPage}
                  scale={scale}
                  rotation={rotation}
                  readingTheme={readingTheme}
                />
              </div>
            )
          ) : null}
        </div>
      </div>

      {/* Mobile Bottom Compact Controls Bar (Zoom + Page Nav) */}
      <footer className="md:hidden shrink-0 bg-[#073B31] text-white border-t border-emerald-900/60 px-3 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => jumpToPage(currentPage - 1)}
            disabled={currentPage <= 1}
            className="p-1.5 rounded-lg bg-white/10 disabled:opacity-35 cursor-pointer"
            aria-label="Previous Page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold tabular-nums px-1.5">
            {currentPage} / {numPages || '-'}
          </span>
          <button
            type="button"
            onClick={() => jumpToPage(currentPage + 1)}
            disabled={currentPage >= numPages}
            className="p-1.5 rounded-lg bg-white/10 disabled:opacity-35 cursor-pointer"
            aria-label="Next Page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.4, Number((s - 0.2).toFixed(2))))}
            className="p-1.5 rounded-lg bg-white/10 cursor-pointer"
            aria-label="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold tabular-nums min-w-[40px] text-center">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(3, Number((s + 0.2).toFixed(2))))}
            className="p-1.5 rounded-lg bg-white/10 cursor-pointer"
            aria-label="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => fitToWidth()}
            className="px-2 py-1 rounded-lg bg-[#E6C575] text-[#1A2A22] text-[10px] font-black cursor-pointer ml-1"
          >
            Fit
          </button>
        </div>
      </footer>
    </div>,
    document.body
  );
}
