// Runs IN the page (the offline bundle, after window.__setInvoice): lets the pages settle, then reads the
// laid-out geometry of every sheet and reports what is wrong. Everything is in sheet px (the 794-wide page).
export const SETTLE_AND_CHECK = String.raw`async (json) => {
  if (json) window.__setInvoice(json);
  await document.fonts.ready;
  const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
  let last = "", same = 0;
  for (let k = 0; k < 400 && same < 6; k++) {
    await frame();
    const sig = [...document.querySelectorAll(".a4-stack .a4-sheet")].map((s) =>
      [...s.querySelectorAll("tbody tr")].map((tr) => (tr.dataset.sn ?? tr.cells[0]?.textContent) + "@" + Math.round(tr.getBoundingClientRect().top)).join(",")
      + "|" + [...s.querySelectorAll("img")].map((i) => i.complete ? 1 : 0).join("")).join("#");
    same = sig === last ? same + 1 : 0;
    last = sig;
  }
  const W = 794, H = 1123;
  const sheets = [...document.querySelectorAll(".a4-stack .a4-sheet")];
  const fails = [];
  const fail = (type, page, detail) => { if (fails.length < 60) fails.push({ type, page, detail }); };
  const isTemplate = !!document.querySelector(".a4-stack [data-template]");
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const over = (top, bottom) => ({ r: Math.round(top.a * top.r + (1 - top.a) * bottom.r), g: Math.round(top.a * top.g + (1 - top.a) * bottom.g), b: Math.round(top.a * top.b + (1 - top.a) * bottom.b), a: 1 });
  const bgOf = (el) => {
    const layers = [];
    for (let a = el; a; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.backgroundImage !== "none" && !a.classList.contains("a4-sheet")) return null; // a picture behind: not judged
      const c = parse(cs.backgroundColor);
      if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; }
      if (a.classList.contains("a4-sheet")) break;
    }
    let col = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = layers.length - 1; i >= 0; i--) col = over(layers[i], col);
    return col;
  };
  const shown = [];
  let totalsSeen = 0;
  sheets.forEach((sheet, p) => {
    const page = p + 1;
    const sr = sheet.getBoundingClientRect();
    const k = sr.width / W;
    const R = (r) => ({ left: (r.left - sr.left) / k, right: (r.right - sr.left) / k, top: (r.top - sr.top) / k, bottom: (r.bottom - sr.top) / k });
    const bands = [...sheet.children].filter((c) => getComputedStyle(c).position === "absolute" && c.style.bottom !== "").map((c) => R(c.getBoundingClientRect()));
    const footerTop = Math.min(H, ...bands.filter((b) => b.bottom - b.top > 20).map((b) => b.top));
    const docRoot = sheet.querySelector("[data-template]") ?? sheet.firstElementChild?.firstElementChild;
    // 1. The page itself overflowing: content past its own box (cut at the bottom, above the footer).
    if (docRoot && docRoot.scrollHeight > docRoot.clientHeight + 1) fail("page-overflow", page, (docRoot.scrollHeight - docRoot.clientHeight) + "px past the page");
    // 2. Every text fragment.
    const texts = [];
    const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.textContent.trim()) continue;
      const el = node.parentElement;
      if (el.closest("[data-layer], [aria-hidden='true'], button, svg")) continue; // svg text is part of a picture
      if (getComputedStyle(el).visibility === "hidden") continue; // not drawn (a sign-off that gave way to the summary)
      range.selectNodeContents(node);
      const rects = [...range.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5).map(R);
      if (!rects.length) continue;
      const inFooter = rects[0].top >= footerTop - 1 || !!el.closest("[class*='mb-1']");
      texts.push({ node, el, rects, inFooter });
    }
    // Pictures laid behind text (a header photo, a background): contrast over a photo is not judged here.
    const behind = [...sheet.querySelectorAll("img")].filter((im) => getComputedStyle(im).position === "absolute" && !["Stamp", "Signature", "Payment stamp"].includes(im.getAttribute("alt"))).map((im) => R(im.getBoundingClientRect()));
    // 2a. Clipped / off the page / into the footer / outside its own box.
    for (const t of texts) {
      const cs = getComputedStyle(t.el);
      const fs = parseFloat(cs.fontSize);
      for (const r of t.rects) {
        if (r.left < -0.5 || r.right > W + 0.5 || r.top < -0.5 || r.bottom > H + 0.5) { fail("off-page", page, t.node.textContent.slice(0, 40)); break; }
        if (!t.inFooter && r.bottom > footerTop + 1) { fail("into-footer", page, t.node.textContent.slice(0, 40)); break; }
        // Ancestors that clip.
        let clipped = false;
        for (let a = t.el; a && a !== sheet; a = a.parentElement) {
          const acs = getComputedStyle(a);
          if (acs.overflowX !== "visible" || acs.overflowY !== "visible") {
            const ar = R(a.getBoundingClientRect());
            if (r.left < ar.left - 1 || r.right > ar.right + 1 || r.top < ar.top - 1.5 || r.bottom > ar.bottom + 1.5) { clipped = true; break; }
          }
        }
        if (clipped) { fail("clipped", page, t.node.textContent.slice(0, 40)); break; }
      }
      // Outside its own block box horizontally (a nowrap figure running out of its cell).
      let box = t.el;
      while (box && box !== sheet && getComputedStyle(box).display.startsWith("inline")) box = box.parentElement;
      if (box && box !== sheet) {
        const br = R(box.getBoundingClientRect());
        const bcs = getComputedStyle(box);
        const pl = parseFloat(bcs.paddingLeft) || 0, pr = parseFloat(bcs.paddingRight) || 0;
        for (const r of t.rects) {
          if (r.left < br.left - 1 || r.right > br.right + 1) { fail("out-of-box", page, t.node.textContent.slice(0, 40) + " (" + Math.round(r.right - r.left) + " in " + Math.round(br.right - br.left) + ")"); break; }
          if (box.tagName === "TD" && (r.left < br.left + pl - 2 || r.right > br.right - pr + 2)) { fail("cell-overflow", page, t.node.textContent.slice(0, 40)); break; }
        }
      }
      if (t.inFooter) continue;
      // 2b. Minimum size, margins.
      if (fs < 9 - 0.01) fail("font-too-small", page, fs.toFixed(1) + "px: " + t.node.textContent.slice(0, 30));
      for (const r of t.rects) if (r.left < 20 || r.right > W - 20) { fail("margin", page, Math.round(r.left) + ".." + Math.round(r.right) + ": " + t.node.textContent.slice(0, 30)); break; }
      // 2c. Contrast against what it sits on.
      const fg = parse(cs.color);
      const overPhoto = behind.some((b) => t.rects.some((r) => Math.min(b.right, r.right) > Math.max(b.left, r.left) && Math.min(b.bottom, r.bottom) > Math.max(b.top, r.top)));
      const bg = overPhoto ? null : bgOf(t.el);
      if (fg && bg) {
        const c = ratio(over(fg, bg), bg);
        const large = fs >= 24 || (fs >= 18.66 && Number(cs.fontWeight) >= 700);
        if (c < (large ? 3 : 4.5) - 0.01) fail("contrast", page, c.toFixed(2) + ":1 " + cs.color + " on rgb(" + bg.r + "," + bg.g + "," + bg.b + "): " + t.node.textContent.slice(0, 30));
      }
    }
    // 2d. Overlaps between different text fragments, and text over pictures (logo). Glyph boxes are taken
    //     inset to roughly the ink (the line box carries the font's whole ascent and descent).
    const ink = (r) => { const h = r.bottom - r.top; return { left: r.left + 0.5, right: r.right - 0.5, top: r.top + h * 0.18, bottom: r.bottom - h * 0.18 }; };
    const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
    const all = [];
    texts.forEach((t, i) => t.rects.forEach((r) => all.push({ i, r: ink(r), t })));
    all.sort((a, b) => a.r.top - b.r.top);
    let overlaps = 0;
    for (let x = 0; x < all.length; x++) {
      for (let y = x + 1; y < all.length && all[y].r.top < all[x].r.bottom; y++) {
        if (all[x].i === all[y].i) continue;
        if (hit(all[x].r, all[y].r)) { overlaps++; if (overlaps <= 3) fail("overlap", page, JSON.stringify(all[x].t.node.textContent.slice(0, 24)) + " × " + JSON.stringify(all[y].t.node.textContent.slice(0, 24))); }
      }
    }
    const pics = [...sheet.querySelectorAll("img, svg[data-generated-logo]")].filter((im) => !im.closest("[data-layer]") && !["Stamp", "Signature", "Payment stamp"].includes(im.getAttribute("alt")) && getComputedStyle(im).position !== "absolute");
    for (const im of pics) {
      const ir = R(im.getBoundingClientRect());
      if (ir.right - ir.left < 2) continue;
      if (ir.left < -0.5 || ir.right > W + 0.5) fail("image-off-page", page, im.getAttribute("alt") || "logo");
      for (const t of texts) if (!t.inFooter && t.rects.some((r) => hit(ink(r), ir))) { fail("text-over-image", page, t.node.textContent.slice(0, 30)); break; }
    }
    // 3. Money: one line, inside its box.
    for (const m of sheet.querySelectorAll("[data-money]")) {
      range.selectNodeContents(m);
      const rs = [...range.getClientRects()].filter((r) => r.width > 0.5).map(R);
      const tops = new Set(rs.map((r) => Math.round(r.top / 3)));
      if (tops.size > 1) fail("money-wrapped", page, m.textContent);
      if (m.scrollWidth > m.clientWidth + 1 && m.clientWidth > 0) fail("money-cut", page, m.textContent);
    }
    // 3b. No word of a column title or a label breaks inside itself ("PRIC / E", "AMO / UNT" — Mihrab, owner's phone, 2026-12-21).
    // This audit let that through: it judged cells that overflow (cell-overflow) and money that wraps, but a title whose column
    // was too narrow simply wrapped mid-word and stayed inside its cell. Here each word is measured as its own range: a word
    // that has boxes on two lines was cut in two. Judged for every column title and every small capitalised label.
    {
      const holders = new Set(sheet.querySelectorAll("th, [data-label]"));
      for (const el of sheet.querySelectorAll("*")) {
        if (el.children.length) continue;
        const cs0 = getComputedStyle(el);
        if (cs0.textTransform === "uppercase" && parseFloat(cs0.fontSize) <= 15 && el.textContent.trim()) holders.add(el);
      }
      let split = 0;
      for (const el of holders) {
        const fsz = parseFloat(getComputedStyle(el).fontSize) || 10;
        const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        while (tw.nextNode()) {
          const node = tw.currentNode;
          const txt = node.textContent;
          for (const m of txt.matchAll(/\S+/g)) {
            if (m[0].length < 3) continue;
            range.setStart(node, m.index);
            range.setEnd(node, m.index + m[0].length);
            const rs = [...range.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5);
            if (rs.length < 2) continue;
            const top = Math.min(...rs.map((r) => r.top)), bottom = Math.max(...rs.map((r) => r.top));
            if (bottom - top > fsz * 0.6) { split++; if (split <= 3) fail("word-split", page, JSON.stringify(m[0]) + " on " + (el.tagName === "TH" ? "column title" : "label")); }
          }
        }
      }
    }
    // 4. Rows: whole, on exactly one page.
    for (const tr of sheet.querySelectorAll("tbody tr")) {
      const sn = tr.dataset.sn ?? tr.cells[0]?.textContent.trim();
      if (!sn) continue;
      const r = R(tr.getBoundingClientRect());
      const whole = r.top >= -0.5 && r.bottom <= footerTop + 0.5 && (!docRoot || r.bottom <= R(docRoot.getBoundingClientRect()).bottom + 0.5);
      if (whole) shown.push([Number(sn), page]); else fail("row-cut", page, "line " + sn);
    }
    // 5. Totals: whole, on the last page.
    for (const tb of sheet.querySelectorAll("[data-totals]")) {
      totalsSeen++;
      const r = R(tb.getBoundingClientRect());
      if (r.bottom > footerTop + 0.5 || (docRoot && r.bottom > R(docRoot.getBoundingClientRect()).bottom + 0.5)) fail("totals-cut", page, "");
    }
    // 6. Blocks (summary, notes, remarks, tax summary) whole.
    for (const bl of sheet.querySelectorAll("[data-block], [data-remarks]")) {
      const r = R(bl.getBoundingClientRect());
      if (r.height > 0 && r.bottom > footerTop + 0.5) fail("block-cut", page, bl.textContent.slice(0, 30));
    }
    // 7. Overlays (stamp, signature) stay on the sheet.
    for (const im of sheet.querySelectorAll("img[alt='Stamp'], img[alt='Signature'], img[alt='Payment stamp']")) {
      const r = R(im.getBoundingClientRect());
      if (r.left < -0.5 || r.right > W + 0.5 || r.top < -0.5 || r.bottom > H + 0.5) fail("overlay-off-page", page, im.alt);
    }
  });
  return { pages: sheets.length, shown, totalsSeen, fails, isTemplate };
}`;
