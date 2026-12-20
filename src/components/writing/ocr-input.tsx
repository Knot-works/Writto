import { useState, useCallback, useRef, useEffect } from "react";
import { callOcrHandwriting, isRateLimitError, getRateLimitMessage, isProOnlyError } from "@/lib/functions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  Upload,
  X,
  Loader2,
  Check,
  RotateCcw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import * as pdfjsLib from "pdfjs-dist";

// Set up PDF.js worker using Vite's URL handling
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).href;

interface OcrInputProps {
  onComplete: (text: string) => void;
  onCancel: () => void;
}

type OcrStep = "upload" | "pdf-select" | "preview" | "processing" | "confirm";

interface PdfPage {
  pageNum: number;
  thumbnail: string;
}

// Image optimization settings
const MAX_DIMENSION = 2048;
const JPEG_QUALITY = 0.85;
const MAX_FILE_SIZE_MB = 10;
const THUMBNAIL_SIZE = 150;

async function optimizeImage(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    img.onload = () => {
      let { width, height } = img;
      if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        if (width > height) {
          height = Math.round((height / width) * MAX_DIMENSION);
          width = MAX_DIMENSION;
        } else {
          width = Math.round((width / height) * MAX_DIMENSION);
          height = MAX_DIMENSION;
        }
      }

      canvas.width = width;
      canvas.height = height;
      ctx!.fillStyle = "#FFFFFF";
      ctx!.fillRect(0, 0, width, height);
      ctx!.drawImage(img, 0, 0, width, height);

      const base64 = canvas.toDataURL("image/jpeg", JPEG_QUALITY).split(",")[1];
      resolve({ base64, mimeType: "image/jpeg" });
    };

    img.onerror = () => reject(new Error("画像の読み込みに失敗しました"));

    const reader = new FileReader();
    reader.onload = (e) => {
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error("ファイルの読み込みに失敗しました"));
    reader.readAsDataURL(file);
  });
}

async function optimizeImageFromDataUrl(dataUrl: string): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    img.onload = () => {
      let { width, height } = img;
      if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        if (width > height) {
          height = Math.round((height / width) * MAX_DIMENSION);
          width = MAX_DIMENSION;
        } else {
          width = Math.round((width / height) * MAX_DIMENSION);
          height = MAX_DIMENSION;
        }
      }

      canvas.width = width;
      canvas.height = height;
      ctx!.fillStyle = "#FFFFFF";
      ctx!.fillRect(0, 0, width, height);
      ctx!.drawImage(img, 0, 0, width, height);

      const base64 = canvas.toDataURL("image/jpeg", JPEG_QUALITY).split(",")[1];
      resolve({ base64, mimeType: "image/jpeg" });
    };

    img.onerror = () => reject(new Error("画像の変換に失敗しました"));
    img.src = dataUrl;
  });
}

async function renderPdfPage(
  pdf: pdfjsLib.PDFDocumentProxy,
  pageNum: number,
  scale: number
): Promise<string> {
  const page = await pdf.getPage(pageNum);
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  canvas.width = viewport.width;
  canvas.height = viewport.height;

  // White background
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({ canvasContext: ctx, viewport }).promise;
  return canvas.toDataURL("image/jpeg", 0.9);
}

async function parsePdf(file: File): Promise<{ pdf: pdfjsLib.PDFDocumentProxy; pages: PdfPage[] }> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  const pages: PdfPage[] = [];
  const totalPages = pdf.numPages;

  // Generate thumbnails for each page
  for (let i = 1; i <= totalPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 1 });

    // Calculate scale for thumbnail
    const scale = THUMBNAIL_SIZE / Math.max(viewport.width, viewport.height);
    const thumbnail = await renderPdfPage(pdf, i, scale);

    pages.push({ pageNum: i, thumbnail });
  }

  return { pdf, pages };
}

export function OcrInput({ onComplete, onCancel }: OcrInputProps) {
  const [step, setStep] = useState<OcrStep>("upload");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [recognizedText, setRecognizedText] = useState("");
  const [editedText, setEditedText] = useState("");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // PDF specific state
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pdfPages, setPdfPages] = useState<PdfPage[]>([]);
  const [selectedPages, setSelectedPages] = useState<number[]>([]);
  const [previewPage, setPreviewPage] = useState(1); // For large preview display
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pagePreviewUrl, setPagePreviewUrl] = useState<string | null>(null);
  const [processingProgress, setProcessingProgress] = useState<{ current: number; total: number } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const isProcessingRef = useRef(false);

  // Load high-res preview when preview page changes
  useEffect(() => {
    if (!pdfDoc || step !== "pdf-select") return;

    let cancelled = false;
    const loadPreview = async () => {
      const highResScale = 1.5;
      const preview = await renderPdfPage(pdfDoc, previewPage, highResScale);
      if (!cancelled) {
        setPagePreviewUrl(preview);
      }
    };
    loadPreview();

    return () => {
      cancelled = true;
    };
  }, [pdfDoc, previewPage, step]);

  // Toggle page selection
  const togglePageSelection = useCallback((pageNum: number) => {
    setSelectedPages((prev) => {
      if (prev.includes(pageNum)) {
        return prev.filter((p) => p !== pageNum);
      } else {
        return [...prev, pageNum].sort((a, b) => a - b);
      }
    });
  }, []);

  // Select all pages
  const selectAllPages = useCallback(() => {
    setSelectedPages(pdfPages.map((p) => p.pageNum));
  }, [pdfPages]);

  // Deselect all pages
  const deselectAllPages = useCallback(() => {
    setSelectedPages([]);
  }, []);

  const isPdf = (file: File) => {
    return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  };

  const handleFileSelect = useCallback(async (file: File) => {
    // Validate file type
    const validImageTypes = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/heic"];
    const isImage = validImageTypes.includes(file.type) || file.name.toLowerCase().endsWith(".heic");
    const isPdfFile = isPdf(file);

    if (!isImage && !isPdfFile) {
      toast.error("JPEG, PNG, WebP, GIF, またはPDF形式のファイルを選択してください");
      return;
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      toast.error(`ファイルサイズは${MAX_FILE_SIZE_MB}MB以下にしてください`);
      return;
    }

    setSelectedFile(file);
    setError(null);

    if (isPdfFile) {
      // Handle PDF
      setPdfLoading(true);
      try {
        const { pdf, pages } = await parsePdf(file);
        setPdfDoc(pdf);
        setPdfPages(pages);
        setSelectedPages([1]); // Default select first page
        setPreviewPage(1);
        setStep("pdf-select");
      } catch (err) {
        console.error("PDF parse error:", err);
        toast.error("PDFの読み込みに失敗しました");
        setSelectedFile(null);
      } finally {
        setPdfLoading(false);
      }
    } else {
      // Handle image
      setPreviewUrl(URL.createObjectURL(file));
      setStep("preview");
    }
  }, []);

  const handlePdfPageSelect = useCallback(async () => {
    if (!pdfDoc || selectedPages.length === 0) return;

    if (selectedPages.length === 1) {
      // Single page - go to preview step
      setPdfLoading(true);
      try {
        const highResScale = 2.5;
        const dataUrl = await renderPdfPage(pdfDoc, selectedPages[0], highResScale);
        setPreviewUrl(dataUrl);
        setStep("preview");
      } catch (err) {
        console.error("PDF render error:", err);
        toast.error("ページの読み込みに失敗しました");
      } finally {
        setPdfLoading(false);
      }
    } else {
      // Multiple pages - process directly
      setProcessing(true);
      setStep("processing");
      setError(null);
      isProcessingRef.current = true;

      try {
        const results: string[] = [];
        const highResScale = 2.5;

        for (let i = 0; i < selectedPages.length; i++) {
          const pageNum = selectedPages[i];
          setProcessingProgress({ current: i + 1, total: selectedPages.length });

          // Render page
          const dataUrl = await renderPdfPage(pdfDoc, pageNum, highResScale);
          const optimized = await optimizeImageFromDataUrl(dataUrl);

          // OCR
          const result = await callOcrHandwriting(optimized.base64, optimized.mimeType);
          if (result.text.trim()) {
            results.push(result.text.trim());
          }
        }

        const combinedText = results.join("\n\n");
        setRecognizedText(combinedText);
        setEditedText(combinedText);
        setStep("confirm");
      } catch (err) {
        console.error("OCR error:", err);
        if (isProOnlyError(err)) {
          setError("手書き認識機能はProプラン限定です");
          toast.error("手書き認識機能はProプラン限定です。アップグレードしてご利用ください。");
        } else if (isRateLimitError(err)) {
          setError(getRateLimitMessage(err));
          toast.error(getRateLimitMessage(err), { duration: 8000 });
        } else {
          setError("画像の認識に失敗しました。もう一度お試しください。");
          toast.error("画像の認識に失敗しました");
        }
        setStep("pdf-select");
      } finally {
        isProcessingRef.current = false;
        setProcessing(false);
        setProcessingProgress(null);
      }
    }
  }, [pdfDoc, selectedPages]);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file) handleFileSelect(file);
    },
    [handleFileSelect]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFileSelect(file);
    },
    [handleFileSelect]
  );

  const handleProcess = useCallback(async () => {
    if (!previewUrl || isProcessingRef.current) return;
    isProcessingRef.current = true;
    setProcessing(true);
    setStep("processing");
    setError(null);

    try {
      let base64: string;
      let mimeType: string;

      if (selectedFile && !isPdf(selectedFile)) {
        // Optimize image file
        const optimized = await optimizeImage(selectedFile);
        base64 = optimized.base64;
        mimeType = optimized.mimeType;
      } else {
        // Optimize from data URL (PDF page)
        const optimized = await optimizeImageFromDataUrl(previewUrl);
        base64 = optimized.base64;
        mimeType = optimized.mimeType;
      }

      // Call OCR API
      const result = await callOcrHandwriting(base64, mimeType);

      setRecognizedText(result.text);
      setEditedText(result.text);
      setStep("confirm");
    } catch (err) {
      console.error("OCR error:", err);
      if (isProOnlyError(err)) {
        setError("手書き認識機能はProプラン限定です");
        toast.error("手書き認識機能はProプラン限定です。アップグレードしてご利用ください。");
      } else if (isRateLimitError(err)) {
        setError(getRateLimitMessage(err));
        toast.error(getRateLimitMessage(err), { duration: 8000 });
      } else {
        setError("画像の認識に失敗しました。もう一度お試しください。");
        toast.error("画像の認識に失敗しました");
      }
      setStep("preview");
    } finally {
      isProcessingRef.current = false;
      setProcessing(false);
    }
  }, [previewUrl, selectedFile]);

  const handleReset = useCallback(() => {
    setSelectedFile(null);
    if (previewUrl && !previewUrl.startsWith("data:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setRecognizedText("");
    setEditedText("");
    setPdfDoc(null);
    setPdfPages([]);
    setSelectedPages([]);
    setPreviewPage(1);
    setPagePreviewUrl(null);
    setProcessingProgress(null);
    setStep("upload");
    setError(null);
  }, [previewUrl]);

  const handleConfirm = useCallback(() => {
    if (editedText.trim()) {
      onComplete(editedText.trim());
    }
  }, [editedText, onComplete]);

  const wordCount = editedText.trim() ? editedText.trim().split(/\s+/).length : 0;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-sans text-base font-semibold tracking-normal">手書き認識</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">紙やiPadに書いた英文を読み取ります。</p>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onCancel} aria-label="手書き認識を閉じる" className="-mr-1.5 text-muted-foreground">
          <X className="h-4 w-4" strokeWidth={1.75} />
        </Button>
      </div>

      {/* Upload Step */}
      {step === "upload" && (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          className="rounded-xl border border-dashed border-foreground/20 bg-muted/40 px-6 py-10 transition-colors duration-150 hover:border-foreground/30"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,.heic,.pdf,application/pdf"
            onChange={handleFileInputChange}
            className="hidden"
          />

          {pdfLoading ? (
            <div className="flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground" role="status">
              <Loader2 className="h-4 w-4 animate-spin" />
              PDFを読み込み中…
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="space-y-1">
                <p className="font-medium">画像またはPDFをここにドロップ</p>
                <p className="text-sm text-muted-foreground">
                  JPEG・PNG・WebP・GIF・PDF（{MAX_FILE_SIZE_MB}MBまで）
                </p>
              </div>
              <Button variant="outline" className="gap-2" onClick={() => fileInputRef.current?.click()}>
                <Upload className="h-4 w-4" strokeWidth={1.75} />
                ファイルを選択
              </Button>
            </div>
          )}
        </div>
      )}

      {/* PDF Page Selection Step */}
      {step === "pdf-select" && pdfPages.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">
              ページを選択
              {selectedPages.length > 0 && (
                <span className="ml-2 font-normal tabular-nums text-muted-foreground">
                  {selectedPages.length}ページ選択中
                </span>
              )}
            </p>
            <div className="flex items-center gap-1">
              {pdfPages.length > 1 && (
                <>
                  <Button variant="ghost" size="sm" onClick={selectAllPages}>
                    すべて選択
                  </Button>
                  <Button variant="ghost" size="sm" onClick={deselectAllPages}>
                    選択解除
                  </Button>
                </>
              )}
              <Button variant="ghost" size="sm" onClick={handleReset}>
                別のファイル
              </Button>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[180px_1fr]">
            {/* Thumbnails */}
            <div className="order-2 min-w-0 lg:order-1">
              <div className="flex gap-3 overflow-x-auto p-1 lg:max-h-[420px] lg:flex-col lg:overflow-y-auto lg:overflow-x-visible">
                {pdfPages.map((page) => {
                  const isSelected = selectedPages.includes(page.pageNum);
                  const isPreview = previewPage === page.pageNum;
                  const selectionOrder = selectedPages.indexOf(page.pageNum) + 1;

                  return (
                    <div key={page.pageNum} className="relative shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewPage(page.pageNum)}
                        aria-label={`ページ ${page.pageNum} を表示`}
                        aria-current={isPreview ? "true" : undefined}
                        className={`relative block overflow-hidden rounded-lg border bg-white transition-colors duration-150 ${
                          isPreview
                            ? "border-primary ring-1 ring-primary"
                            : isSelected
                              ? "border-primary/50"
                              : "border-border hover:border-foreground/25"
                        }`}
                      >
                        <img
                          src={page.thumbnail}
                          alt=""
                          className={`h-24 w-auto min-w-[68px] object-contain lg:h-auto lg:w-full ${
                            isSelected ? "" : "opacity-75"
                          }`}
                        />
                        <span className="absolute bottom-1 right-1 rounded bg-foreground/75 px-1.5 text-[10px] font-medium tabular-nums leading-4 text-background">
                          {page.pageNum}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          togglePageSelection(page.pageNum);
                        }}
                        aria-pressed={isSelected}
                        aria-label={`ページ ${page.pageNum} を選択`}
                        className={`absolute left-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-md border transition-colors duration-150 ${
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-transparent hover:border-foreground/40"
                        }`}
                      >
                        {isSelected && selectedPages.length > 1 ? (
                          <span className="text-[11px] font-semibold tabular-nums">{selectionOrder}</span>
                        ) : (
                          <Check className="h-3.5 w-3.5" strokeWidth={2} />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Large preview */}
            <div className="order-1 min-w-0 space-y-2 lg:order-2">
              <div className="relative overflow-hidden rounded-xl border border-border bg-white">
                {pagePreviewUrl ? (
                  <img
                    src={pagePreviewUrl}
                    alt={`ページ ${previewPage} のプレビュー`}
                    className="mx-auto max-h-[420px] w-auto max-w-full object-contain"
                  />
                ) : (
                  <div className="flex h-[300px] items-center justify-center">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => togglePageSelection(previewPage)}
                  aria-pressed={selectedPages.includes(previewPage)}
                  className={selectedPages.includes(previewPage) ? "border-primary text-primary" : ""}
                >
                  {selectedPages.includes(previewPage) ? (
                    <>
                      <Check className="h-4 w-4" strokeWidth={1.75} />
                      選択中
                    </>
                  ) : (
                    "このページを選択"
                  )}
                </Button>

                {pdfPages.length > 1 && (
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="前のページ"
                      onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                      disabled={previewPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
                    </Button>
                    <span className="min-w-12 text-center text-sm tabular-nums text-muted-foreground">
                      {previewPage} / {pdfPages.length}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="次のページ"
                      onClick={() => setPreviewPage((p) => Math.min(pdfPages.length, p + 1))}
                      disabled={previewPage === pdfPages.length}
                    >
                      <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse items-stretch gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              {selectedPages.length === 0
                ? "読み取るページを選んでください。"
                : selectedPages.length === 1
                  ? `ページ ${selectedPages[0]} を読み取ります。`
                  : `${selectedPages.length}ページを順番に読み取ってつなげます。`}
            </p>
            <Button onClick={handlePdfPageSelect} disabled={pdfLoading || selectedPages.length === 0}>
              {pdfLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              {selectedPages.length <= 1 ? "文字を読み取る" : `${selectedPages.length}ページを読み取る`}
            </Button>
          </div>
        </div>
      )}

      {/* Preview Step */}
      {step === "preview" && previewUrl && (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-xl border border-border bg-muted/40">
            <img src={previewUrl} alt="選んだ画像" className="mx-auto max-h-[420px] max-w-full object-contain" />
          </div>

          {error && (
            <p role="alert" className="flex items-start gap-2 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={handleReset}>
              別のファイルを選択
            </Button>
            <Button onClick={handleProcess}>文字を読み取る</Button>
          </div>
        </div>
      )}

      {/* Processing Step */}
      {step === "processing" && (
        <div className="flex flex-col items-center gap-3 py-12 text-center" role="status">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          <p className="font-medium">文字を読み取っています</p>
          <p className="text-sm tabular-nums text-muted-foreground">
            {processingProgress
              ? `ページ ${processingProgress.current} / ${processingProgress.total}`
              : "画像から英文を読み取っています。"}
          </p>
          {processingProgress && processingProgress.total > 1 && (
            <div className="mt-1 h-1 w-48 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full w-full origin-left rounded-full bg-primary transition-transform duration-300 ease-out"
                style={{
                  transform: `scaleX(${processingProgress.current / processingProgress.total})`,
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Confirm Step */}
      {step === "confirm" && (
        <div className="space-y-4">
          <div className="flex items-start gap-4">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="読み取った画像"
                className="h-16 w-16 shrink-0 rounded-lg border border-border object-cover"
              />
            ) : null}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">
                {selectedPages.length > 1
                  ? `${selectedPages.length}ページを読み取りました`
                  : "読み取りました"}
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">内容を確かめて、違うところは直してください。</p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="ocr-result" className="text-sm text-muted-foreground">
                読み取った英文
              </label>
              <span className="text-sm tabular-nums text-muted-foreground">{wordCount}語</span>
            </div>
            <Textarea
              id="ocr-result"
              value={editedText}
              onChange={(e) => setEditedText(e.target.value)}
              rows={8}
              lang="en"
              className="min-h-[200px] resize-none rounded-xl bg-card text-base leading-[1.8] shadow-none"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" className="gap-1.5 text-muted-foreground" onClick={handleReset}>
              <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
              やり直す
            </Button>
            <Button onClick={handleConfirm} disabled={!editedText.trim()}>
              この英文を解答欄に入れる
            </Button>
          </div>
        </div>
      )}

      {/* Tips */}
      {step === "upload" && (
        <div>
          <p className="text-sm font-medium">きれいに読み取るコツ</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground marker:text-muted-foreground/60">
            <li>明るい場所で撮る</li>
            <li>白っぽい紙を使う</li>
            <li>文字がはっきり見えるように撮る</li>
            <li>iPadのメモはPDFで書き出すと精度が上がる</li>
          </ul>
        </div>
      )}
    </div>
  );
}
