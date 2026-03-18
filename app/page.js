"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { QUOTES, LANGUAGE_CONFIG, CATEGORY_COLORS } from "../lib/quotes";
import { createRecommendationEngine } from "../lib/engine";

// ─── SVG Icons ────────────────────────────────────────────────────────────────
function HeartIcon({ filled }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill={filled ? "#ef4444" : "none"} stroke={filled ? "#ef4444" : "currentColor"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}
function ThumbsDownIcon({ filled }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? "#9ca3af" : "none"} stroke={filled ? "#9ca3af" : "currentColor"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17" />
    </svg>
  );
}
function RotateIcon({ spinning }) {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={spinning ? "rotate-spin" : ""}>
      <polyline points="23 4 23 10 17 10" />
      <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
    </svg>
  );
}
function ShareIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
    </svg>
  );
}
function CopyIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
    </svg>
  );
}
function DownloadIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  );
}
function PhotoIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/>
      <polyline points="21 15 16 10 5 21"/>
    </svg>
  );
}

// ─── Image Share / Download Panel ─────────────────────────────────────────────
function ImageSharePanel({ quote, language, image, onClose }) {
  const canvasRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [copyMsg, setCopyMsg] = useState(null);
  const [generating, setGenerating] = useState(false);

  const generateCard = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas || !image?.url) return;
    setGenerating(true);

    const ctx = canvas.getContext("2d");
    const W = 1080, H = 1080;
    canvas.width = W; canvas.height = H;

    try {
      // Load background image
      const img = new Image();
      img.crossOrigin = "anonymous";
      await new Promise((resolve, reject) => {
        img.onload = resolve; img.onerror = reject;
        img.src = image.urlFull || image.url;
      });

      // Draw background (cover fit)
      const scale = Math.max(W / img.width, H / img.height);
      const sw = img.width * scale, sh = img.height * scale;
      ctx.drawImage(img, (W - sw) / 2, (H - sh) / 2, sw, sh);

      // Dark gradient overlay for readability
      const overlay = ctx.createLinearGradient(0, 0, 0, H);
      overlay.addColorStop(0, "rgba(0,0,0,0.08)");
      overlay.addColorStop(0.4, "rgba(0,0,0,0.35)");
      overlay.addColorStop(0.75, "rgba(0,0,0,0.75)");
      overlay.addColorStop(1, "rgba(0,0,0,0.88)");
      ctx.fillStyle = overlay;
      ctx.fillRect(0, 0, W, H);

      const MARGIN = 90;
      const textMaxW = W - MARGIN * 2;
      const isDevanagari = language === "hindi" || language === "sanskrit";
      const isUrdu = language === "urdu";
      const fontSerif = isDevanagari ? "Noto Sans Devanagari, sans-serif" : isUrdu ? "Noto Nastaliq Urdu, Georgia, serif" : "Playfair Display, Georgia, serif";
      const fontSans = "Inter, sans-serif";
      const catColor = CATEGORY_COLORS[quote.category] || "#f59e0b";

      // Word wrap helper
      const wrapText = (ctx, text, maxW) => {
        const words = text.split(" ");
        const lines = []; let line = "";
        for (const word of words) {
          const test = line + (line ? " " : "") + word;
          if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = word; }
          else line = test;
        }
        if (line) lines.push(line);
        return lines;
      };

      // ── Big decorative quote mark ──
      ctx.font = `bold 220px ${fontSerif}`;
      ctx.fillStyle = catColor + "22";
      ctx.fillText("\u201C", MARGIN - 10, 320);

      // ── Language badge ──
      const config = LANGUAGE_CONFIG[language];
      ctx.font = `600 26px ${fontSans}`;
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.fillText(`${config.icon}  ${config.label}`, MARGIN, 200);

      // ── Accent line ──
      ctx.fillStyle = catColor;
      ctx.fillRect(MARGIN, 230, 50, 4);

      // ── Quote text ──
      const fontSize = quote.text.length > 160 ? 52 : quote.text.length > 90 ? 60 : 70;
      ctx.font = `400 ${fontSize}px ${fontSerif}`;
      ctx.fillStyle = "#ffffff";
      const lines = wrapText(ctx, quote.text, textMaxW);
      const lineH = fontSize * 1.5;
      const totalH = lines.length * lineH;

      // Vertical center in lower 60% of card
      let textStartY = Math.max(400, (H * 0.72) - totalH / 2);
      lines.forEach((l, i) => {
        ctx.fillText(l, MARGIN, textStartY + i * lineH);
      });
      let cursor = textStartY + lines.length * lineH + 44;

      // ── Translation (Sanskrit) ──
      if (quote.translation) {
        ctx.fillStyle = catColor + "55";
        ctx.fillRect(MARGIN, cursor, 60, 3);
        cursor += 30;
        ctx.font = `italic 36px ${fontSans}`;
        ctx.fillStyle = "rgba(255,255,255,0.65)";
        const tLines = wrapText(ctx, quote.translation, textMaxW);
        tLines.forEach((l, i) => { ctx.fillText(l, MARGIN, cursor + i * 50); });
        cursor += tLines.length * 50 + 30;
      }

      // ── Author ──
      ctx.font = `500 34px ${fontSans}`;
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.fillText("— " + quote.author, MARGIN, Math.min(cursor, H - 160));

      // ── Category pill ──
      const pillY = H - 110;
      ctx.font = `bold 24px ${fontSans}`;
      const pillW = ctx.measureText(quote.category).width + 44;
      ctx.fillStyle = catColor + "44";
      // round rect manually
      const rx = MARGIN, ry = pillY - 10, rw = pillW, rh = 40, rr = 20;
      ctx.beginPath();
      ctx.moveTo(rx + rr, ry); ctx.lineTo(rx + rw - rr, ry);
      ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + rr);
      ctx.lineTo(rx + rw, ry + rh - rr);
      ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - rr, ry + rh);
      ctx.lineTo(rx + rr, ry + rh);
      ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - rr);
      ctx.lineTo(rx, ry + rr);
      ctx.quadraticCurveTo(rx, ry, rx + rr, ry);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillText(quote.category, MARGIN + 22, pillY + 20);

      // ── Watermark ──
      ctx.font = `500 22px ${fontSans}`;
      ctx.fillStyle = "rgba(255,255,255,0.25)";
      ctx.fillText("✦ Inspiration", W - MARGIN - ctx.measureText("✦ Inspiration").width, H - 60);

      // ── Photo credit ──
      if (image.photographer && image.photographer !== "Unsplash") {
        ctx.font = `400 20px ${fontSans}`;
        ctx.fillStyle = "rgba(255,255,255,0.2)";
        ctx.fillText(`Photo: ${image.photographer} / Unsplash`, MARGIN, H - 60);
      }

      setPreviewUrl(canvas.toDataURL("image/jpeg", 0.92));
    } catch (err) {
      console.error("Canvas error:", err);
    }
    setGenerating(false);
  }, [quote, language, image]);

  useEffect(() => {
    const t = setTimeout(generateCard, 150);
    return () => clearTimeout(t);
  }, [generateCard]);

  const downloadCard = () => {
    if (!previewUrl) return;
    const a = document.createElement("a");
    a.href = previewUrl;
    a.download = `inspiration-${language}-${Date.now()}.jpg`;
    a.click();
  };

  const copyCard = async () => {
    if (!previewUrl) return;
    try {
      const blob = await (await fetch(previewUrl)).blob();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setCopyMsg("Copied! 🎉");
    } catch {
      setCopyMsg("Use Download instead");
    }
    setTimeout(() => setCopyMsg(null), 2000);
  };

  const shareNative = async () => {
    if (!previewUrl) { downloadCard(); return; }
    if (!navigator.share) { downloadCard(); return; }
    try {
      const blob = await (await fetch(previewUrl)).blob();
      const file = new File([blob], "inspiration.jpg", { type: "image/jpeg" });
      await navigator.share({ files: [file], title: "Inspiration", text: quote.text });
    } catch { downloadCard(); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.9)", backdropFilter: "blur(12px)" }}
      onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl overflow-hidden" style={{ background: "rgba(20,20,25,0.98)", border: "1px solid rgba(255,255,255,0.1)" }} onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center p-4 border-b" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
          <h3 className="font-bold text-white text-base">Share Quote Card</h3>
          <button onClick={onClose} className="text-white/50 hover:text-white text-xl bg-transparent border-none cursor-pointer p-1">✕</button>
        </div>

        {/* Preview */}
        <div className="relative mx-4 mt-4 rounded-xl overflow-hidden" style={{ aspectRatio: "1/1", background: "#0a0a0a" }}>
          {generating && (
            <div className="absolute inset-0 shimmer rounded-xl flex items-center justify-center">
              <span className="text-white/40 text-sm">Generating...</span>
            </div>
          )}
          {previewUrl && !generating && <img src={previewUrl} alt="Quote card" className="w-full h-full object-cover" />}
        </div>

        {copyMsg && <div className="text-center text-sm mt-3 text-emerald-400 font-medium">{copyMsg}</div>}

        {/* Action buttons */}
        <div className="grid grid-cols-3 gap-2 p-4">
          <button onClick={downloadCard}
            className="py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            style={{ background: "#f59e0b", color: "#000", border: "none" }}>
            <DownloadIcon /> Save
          </button>
          <button onClick={copyCard}
            className="py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            style={{ background: "rgba(255,255,255,0.08)", color: "#fff", border: "1px solid rgba(255,255,255,0.12)" }}>
            <CopyIcon /> Copy
          </button>
          <button onClick={shareNative}
            className="py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            style={{ background: "rgba(255,255,255,0.08)", color: "#fff", border: "1px solid rgba(255,255,255,0.12)" }}>
            <ShareIcon /> Share
          </button>
        </div>

        {/* Copy text */}
        <div className="px-4 pb-4">
          <button onClick={() => { navigator.clipboard.writeText(`"${quote.text}" — ${quote.author}`); setCopyMsg("Text copied!"); setTimeout(() => setCopyMsg(null), 1500); }}
            className="w-full py-2.5 rounded-xl text-xs cursor-pointer"
            style={{ background: "transparent", color: "rgba(255,255,255,0.35)", border: "1px solid rgba(255,255,255,0.06)" }}>
            📋 Copy Text Only
          </button>
        </div>

        <canvas ref={canvasRef} style={{ display: "none" }} />
      </div>
    </div>
  );
}

// ─── History Drawer ───────────────────────────────────────────────────────────
function HistoryDrawer({ history, onClose }) {
  return (
    <div className="fixed top-0 right-0 bottom-0 w-80 max-w-full z-50 slide-in overflow-y-auto"
      style={{ background: "rgba(8,8,12,0.97)", backdropFilter: "blur(20px)", borderLeft: "1px solid rgba(255,255,255,0.08)" }}>
      <div className="p-5">
        <div className="flex justify-between items-center mb-5">
          <h3 className="text-white font-bold text-lg">History ({history.length})</h3>
          <button onClick={onClose} className="text-white/50 hover:text-white text-xl bg-transparent border-none cursor-pointer">✕</button>
        </div>
        {history.length === 0 && <p className="text-white/30 text-center text-sm mt-10">No quotes yet. Hit rotate!</p>}
        {[...history].reverse().map((item, i) => (
          <div key={i} className="rounded-xl p-4 mb-3" style={{
            background: "rgba(255,255,255,0.04)",
            border: `1px solid rgba(255,255,255,0.07)`,
            borderLeft: `3px solid ${item.reaction === "liked" ? "#ef4444" : "rgba(255,255,255,0.1)"}`,
          }}>
            {item.image?.thumb && (
              <img src={item.image.thumb} alt="" className="w-full h-20 object-cover rounded-lg mb-2 opacity-80" />
            )}
            <p className="text-white/80 text-sm leading-relaxed mb-2 line-clamp-3">{item.quote.text}</p>
            <p className="text-white/35 text-xs">— {item.quote.author}</p>
            <div className="flex justify-between items-center mt-2">
              <span className="text-[10px] text-white/25">{LANGUAGE_CONFIG[item.language]?.icon} {item.quote.category}</span>
              <span className="text-xs">{item.reaction === "liked" ? "❤️" : item.reaction === "disliked" ? "👎" : "—"}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Setup Banner (for missing API key) ───────────────────────────────────────
function SetupBanner({ onDismiss }) {
  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-32px)] max-w-md">
      <div className="rounded-2xl p-4 text-sm" style={{ background: "rgba(245,158,11,0.15)", border: "1px solid rgba(245,158,11,0.4)" }}>
        <div className="flex justify-between items-start gap-2">
          <div>
            <p className="text-amber-300 font-semibold mb-1">🔑 Add Unsplash API Key for real photos</p>
            <p className="text-amber-200/70 text-xs leading-relaxed">
              Get a free key at <strong>unsplash.com/developers</strong> → set <code className="bg-black/30 px-1 rounded">UNSPLASH_ACCESS_KEY</code> in Vercel env vars.
              Currently showing sample images.
            </p>
          </div>
          <button onClick={onDismiss} className="text-amber-300/50 hover:text-amber-300 bg-transparent border-none cursor-pointer text-base flex-shrink-0">✕</button>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function ImageQuoteApp() {
  const engineRef = useRef(null);
  if (!engineRef.current) engineRef.current = createRecommendationEngine();
  const engine = engineRef.current;

  const [currentQuote, setCurrentQuote] = useState(null);
  const [currentLang, setCurrentLang] = useState("english");
  const [currentImage, setCurrentImage] = useState(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [reaction, setReaction] = useState(null);
  const [history, setHistory] = useState([]);
  const [animState, setAnimState] = useState("enter");
  const [isSpinning, setIsSpinning] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [toast, setToast] = useState(null);
  const [quoteNum, setQuoteNum] = useState(0);
  const imgRef = useRef(null);

  // Fetch a background image from Unsplash API
  const fetchImage = useCallback(async (category, language) => {
    setImageLoading(true);
    setImageLoaded(false);
    try {
      const res = await fetch(`/api/unsplash?category=${encodeURIComponent(category)}&language=${language}`);
      const data = await res.json();
      if (data.image) {
        setCurrentImage(data.image);
        // Check if API key is missing (placeholder image)
        if (data.image.photographer === "Unsplash") {
          setShowSetup(true);
        }
      }
    } catch (err) {
      console.error("Failed to fetch image:", err);
    }
    setImageLoading(false);
  }, []);

  // Initialize
  useEffect(() => {
    const lang = engine.getWeightedLanguage([]);
    const quote = engine.getWeightedQuote(lang, []);
    setCurrentLang(lang);
    setCurrentQuote(quote);
    setQuoteNum(1);
    fetchImage(quote.category, lang);
  }, [engine, fetchImage]);

  // Get next quote + image
  const getNext = useCallback(() => {
    if (currentQuote) {
      const r = reaction || "neutral";
      setHistory(h => [...h, { quote: currentQuote, language: currentLang, reaction: r, image: currentImage }]);
      if (reaction) engine.recordReaction(currentLang, currentQuote.category, reaction);
    }

    setAnimState("exit");
    setIsSpinning(true);

    setTimeout(() => {
      const lang = engine.getWeightedLanguage([]);
      const quote = engine.getWeightedQuote(lang, []);
      setCurrentLang(lang);
      setCurrentQuote(quote);
      setReaction(null);
      setQuoteNum(n => n + 1);
      setAnimState("enter");
      setIsSpinning(false);
      fetchImage(quote.category, lang);
    }, 350);
  }, [currentQuote, currentLang, reaction, engine, currentImage, fetchImage]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  };

  const handleCopyText = () => {
    if (!currentQuote) return;
    navigator.clipboard.writeText(`"${currentQuote.text}" — ${currentQuote.author}`);
    showToast("Copied! 📋");
  };

  if (!currentQuote) return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="text-white/30 text-sm">Loading...</div>
    </div>
  );

  const catColor = CATEGORY_COLORS[currentQuote.category] || "#f59e0b";
  const config = LANGUAGE_CONFIG[currentLang];
  const isDevanagari = currentLang === "hindi" || currentLang === "sanskrit";

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-black">
      {/* ── Background Image ── */}
      <div className="absolute inset-0 z-0">
        {currentImage && (
          <img
            ref={imgRef}
            key={currentImage.url}
            src={currentImage.url}
            alt={currentImage.description || "background"}
            className={`w-full h-full object-cover ${imageLoaded ? "img-fade" : "opacity-0"}`}
            onLoad={() => setImageLoaded(true)}
            crossOrigin="anonymous"
          />
        )}
        {/* Gradient overlay — always present */}
        <div className="absolute inset-0"
          style={{
            background: "linear-gradient(to bottom, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.15) 30%, rgba(0,0,0,0.5) 60%, rgba(0,0,0,0.85) 100%)",
          }} />
        {/* Image loading shimmer */}
        {imageLoading && !imageLoaded && (
          <div className="absolute inset-0 shimmer" />
        )}
      </div>

      {/* ── Setup Banner ── */}
      {showSetup && <SetupBanner onDismiss={() => setShowSetup(false)} />}

      {/* ── Header ── */}
      <div className="relative z-10 flex justify-between items-center px-5 pt-5 pb-2 safe-top">
        <div>
          <h1 className="text-white font-bold text-lg tracking-tight">✦ Inspiration</h1>
          <p className="text-white/35 text-[11px]">#{quoteNum} · {history.filter(h => h.reaction === "liked").length} ❤️</p>
        </div>
        <button
          onClick={() => setShowHistory(true)}
          className="px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
          style={{ background: "rgba(255,255,255,0.1)", color: "#fff", border: "1px solid rgba(255,255,255,0.15)", backdropFilter: "blur(8px)" }}>
          📜 {history.length}
        </button>
      </div>

      {/* ── Language + Category Badges ── */}
      <div className="relative z-10 flex flex-wrap gap-2 px-5 mt-2">
        <span className="px-3 py-1 rounded-full text-xs font-semibold"
          style={{ background: "rgba(255,255,255,0.1)", color: "#fff", backdropFilter: "blur(8px)", border: "1px solid rgba(255,255,255,0.12)" }}>
          {config.icon} {config.label}
        </span>
        <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider"
          style={{ background: `${catColor}33`, color: catColor, border: `1px solid ${catColor}55` }}>
          {currentQuote.category}
        </span>
      </div>

      {/* ── Quote Card ── */}
      <div className={`relative z-10 mx-5 mt-auto mb-0 ${animState === "enter" ? "quote-enter" : "quote-exit"}`}
        style={{ position: "absolute", bottom: "220px", left: 0, right: 0, margin: "0 20px" }}>

        {/* Big decorative quote mark */}
        <div className="text-7xl leading-none mb-[-10px] opacity-40"
          style={{ color: catColor, fontFamily: "Georgia, serif" }}>❝</div>

        {/* Quote text */}
        <p className="text-white text-xl sm:text-2xl leading-relaxed font-light mb-4 drop-shadow-lg"
          style={{ fontFamily: isDevanagari ? "'Noto Sans Devanagari', sans-serif" : "'Playfair Display', Georgia, serif", textShadow: "0 2px 20px rgba(0,0,0,0.8)" }}>
          {currentQuote.text}
        </p>

        {/* Translation */}
        {currentQuote.translation && (
          <div className="mb-4 pl-4" style={{ borderLeft: `3px solid ${catColor}66` }}>
            <p className="text-white/60 text-sm italic leading-relaxed"
              style={{ fontFamily: "'Noto Sans Devanagari', sans-serif" }}>
              {currentQuote.translation}
            </p>
          </div>
        )}

        {/* Author */}
        <p className="text-white/60 text-sm text-right">— {currentQuote.author}</p>
      </div>

      {/* ── Photo Credit ── */}
      {currentImage && currentImage.photographer && currentImage.photographer !== "Unsplash" && (
        <div className="absolute z-10 bottom-[200px] right-5">
          <a href={currentImage.photographerUrl} target="_blank" rel="noopener noreferrer"
            className="text-white/25 text-[10px] hover:text-white/50 transition-colors"
            style={{ textDecoration: "none" }}>
            <PhotoIcon /> {currentImage.photographer} / Unsplash
          </a>
        </div>
      )}

      {/* ── Action Buttons Bar ── */}
      <div className="absolute z-10 bottom-0 left-0 right-0 safe-bottom"
        style={{ background: "linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.6) 100%)", backdropFilter: "blur(10px)" }}>
        <div className="flex items-center justify-center gap-5 py-6">
          {/* Share / Download Card */}
          <button onClick={() => setShowShare(true)}
            className="w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition-all active:scale-90"
            style={{ background: "rgba(255,255,255,0.1)", border: "1.5px solid rgba(255,255,255,0.2)", color: "#fff" }}>
            <ShareIcon />
          </button>

          {/* Dislike */}
          <button onClick={() => setReaction(r => r === "disliked" ? null : "disliked")}
            className="w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition-all active:scale-90"
            style={{
              background: reaction === "disliked" ? "rgba(156,163,175,0.25)" : "rgba(255,255,255,0.08)",
              border: `1.5px solid ${reaction === "disliked" ? "#9ca3af" : "rgba(255,255,255,0.15)"}`,
              color: "#fff",
            }}>
            <ThumbsDownIcon filled={reaction === "disliked"} />
          </button>

          {/* Rotate — main CTA */}
          <button onClick={getNext}
            className="w-20 h-20 rounded-full flex items-center justify-center cursor-pointer active:scale-90 pulse-glow transition-transform"
            style={{ background: "rgba(255,255,255,0.15)", border: "2px solid rgba(255,255,255,0.35)", color: "#fff", backdropFilter: "blur(10px)" }}>
            <RotateIcon spinning={isSpinning} />
          </button>

          {/* Like */}
          <button onClick={() => setReaction(r => r === "liked" ? null : "liked")}
            className="w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition-all active:scale-90"
            style={{
              background: reaction === "liked" ? "rgba(239,68,68,0.2)" : "rgba(255,255,255,0.08)",
              border: `1.5px solid ${reaction === "liked" ? "#ef4444" : "rgba(255,255,255,0.15)"}`,
              color: "#fff",
            }}>
            <HeartIcon filled={reaction === "liked"} />
          </button>

          {/* Copy text */}
          <button onClick={handleCopyText}
            className="w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition-all active:scale-90"
            style={{ background: "rgba(255,255,255,0.08)", border: "1.5px solid rgba(255,255,255,0.15)", color: "#fff" }}>
            <CopyIcon />
          </button>
        </div>
      </div>

      {/* ── Toast ── */}
      {toast && (
        <div className="fixed bottom-32 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl text-sm font-medium text-emerald-300"
          style={{ background: "rgba(16,185,129,0.15)", border: "1px solid rgba(16,185,129,0.3)", backdropFilter: "blur(8px)" }}>
          {toast}
        </div>
      )}

      {/* ── Panels ── */}
      {showShare && currentImage && (
        <ImageSharePanel quote={currentQuote} language={currentLang} image={currentImage} onClose={() => setShowShare(false)} />
      )}
      {showHistory && <HistoryDrawer history={history} onClose={() => setShowHistory(false)} />}
    </div>
  );
}
