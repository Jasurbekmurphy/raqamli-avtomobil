import { useEffect, useRef, useState } from "react";

/* Rasm bosilganda butun ekranga ochiladi. Ishlaydi: [data-zoom] tugmalar va maʼruza matnidagi rasmlar.
   Ochilgan rasm yana bosilsa ikki barobar yaqinlashadi; fon, × yoki Esc yopadi. */
export default function Zoom() {
  const [it, setIt] = useState(null), [big, setBig] = useState(false), dlg = useRef(null), box = useRef(null);
  useEffect(() => {
    const on = e => {
      const el = e.target.closest?.("[data-zoom], .prose-uz img"); if (!el) return;
      const img = el.matches("img") ? el : el.querySelector("img"), svg = !img && el.querySelector("svg");
      if (!img && !svg) return;
      const vb = svg && svg.viewBox.baseVal;
      setBig(false);
      setIt(img ? { src: img.currentSrc || img.src, alt: img.alt, r: (img.naturalWidth || 16) / (img.naturalHeight || 9) } : { html: svg.outerHTML, alt: "Savolga oid rasm", r: vb.width / vb.height || 1.6 });
    };
    document.addEventListener("click", on); return () => document.removeEventListener("click", on);
  }, []);
  useEffect(() => { if (it && !dlg.current.open) dlg.current.showModal(); }, [it]);
  if (!it) return null;
  const zoom = e => {
    const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, on = !big;
    setBig(on);
    if (on) requestAnimationFrame(() => { const b = box.current; if (b) b.scrollTo(b.scrollWidth * x - b.clientWidth / 2, b.scrollHeight * y - b.clientHeight / 2); });
  };
  const p = { className: `zoom-pic ${big ? "big" : ""}`, style: { "--r": it.r }, onClick: zoom };
  return (
    <dialog ref={dlg} className="zoom" aria-label="Kattalashtirilgan rasm" onClose={() => setIt(null)} onKeyDown={e => e.stopPropagation()}>
      <div ref={box} className="zoom-box" onClick={e => { if (e.target === e.currentTarget) dlg.current.close(); }}>
        {it.src ? <img {...p} src={it.src} alt={it.alt} /> : <div {...p} role="img" aria-label={it.alt} dangerouslySetInnerHTML={{ __html: it.html }} />}
      </div>
      <button type="button" className="zoom-x" onClick={() => dlg.current.close()} aria-label="Yopish">×</button>
    </dialog>
  );
}
