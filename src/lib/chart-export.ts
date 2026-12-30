import interUrl from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url';

/**
 * Turns a rendered chart into one self-contained SVG. PNG, PDF and the clipboard
 * are made from that same SVG, so every format shows exactly the same picture.
 */

const FONT = "'Inter Variable', Inter, 'Segoe UI', Arial, sans-serif";
const PAINT = [
  'fill', 'fill-opacity', 'stroke', 'stroke-opacity', 'stroke-width', 'stroke-dasharray', 'opacity',
  'font-size', 'font-weight', 'text-anchor', 'dominant-baseline',
];

const escapeXml = (text: string) =>
  text.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

/** Splits an element's text into the lines the browser actually laid out. */
const textLines = (element: Element): { text: string; rect: DOMRect }[] => {
  const node = element.firstChild;
  const lines: { text: string; rect: DOMRect }[] = [];
  for (let child = node; child; child = child.nextSibling) {
    if (child.nodeType !== Node.TEXT_NODE) continue;
    const text = child.textContent ?? '';
    for (const match of text.matchAll(/\S+\s*/g)) {
      const range = document.createRange();
      range.setStart(child, match.index);
      range.setEnd(child, match.index + match[0].trimEnd().length);
      const rect = range.getBoundingClientRect();
      const last = lines[lines.length - 1];
      if (last && Math.abs(last.rect.top - rect.top) < 2) last.text += match[0];
      else lines.push({ text: match[0], rect });
    }
  }
  return lines;
};

export const chartToSvg = (root: HTMLElement, background: string | null, padding: number): string => {
  const box = root.getBoundingClientRect();
  const width = Math.round(box.width) + padding * 2;
  const height = Math.round(box.height) + padding * 2;
  const x = (left: number) => (left - box.left + padding).toFixed(1);
  const y = (top: number) => (top - box.top + padding).toFixed(1);
  const parts: string[] = [];

  if (background) parts.push(`<rect width="${width}" height="${height}" fill="${escapeXml(background)}"/>`);

  root.querySelectorAll<HTMLElement>('[data-swatch]').forEach(swatch => {
    const r = swatch.getBoundingClientRect();
    parts.push(`<rect x="${x(r.left)}" y="${y(r.top)}" width="${r.width}" height="${r.height}" rx="2" fill="${escapeXml(getComputedStyle(swatch).backgroundColor)}"/>`);
  });

  root.querySelectorAll<HTMLElement>('[data-text]').forEach(element => {
    const style = getComputedStyle(element);
    textLines(element).forEach(({ text, rect }) => {
      parts.push(
        `<text x="${x(rect.left)}" y="${y(rect.top + rect.height / 2)}" dy="0.35em" font-size="${style.fontSize}" font-weight="${style.fontWeight}" fill="${escapeXml(style.color)}">${escapeXml(text.trimEnd())}</text>`
      );
    });
  });

  root.querySelectorAll<SVGSVGElement>('svg.recharts-surface').forEach(svg => {
    const rect = svg.getBoundingClientRect();
    const clone = svg.cloneNode(true) as SVGSVGElement;
    const originals = svg.querySelectorAll('*');
    clone.querySelectorAll('*').forEach((node, i) => {
      const style = getComputedStyle(originals[i]);
      PAINT.forEach(name => {
        const value = style.getPropertyValue(name);
        if (value) node.setAttribute(name, value);
      });
      node.removeAttribute('class');
      node.removeAttribute('style');
    });
    clone.removeAttribute('class');
    clone.removeAttribute('style');
    clone.setAttribute('x', x(rect.left));
    clone.setAttribute('y', y(rect.top));
    parts.push(new XMLSerializer().serializeToString(clone));
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="${FONT}">${parts.join('')}</svg>`;
};

let fontCss: Promise<string> | undefined;

/** An SVG drawn as an image cannot use the page's fonts, so the font travels with it. */
const loadFont = () =>
  (fontCss ??= fetch(interUrl)
    .then(r => r.blob())
    .then(
      blob =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () =>
            resolve(`<style>@font-face{font-family:'Inter Variable';font-weight:100 900;src:url(${reader.result}) format('woff2')}</style>`);
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(blob);
        })
    )
    .catch(() => {
      fontCss = undefined;
      return '';
    }));

export const withFont = async (svg: string): Promise<string> =>
  svg.replace(/^(<svg[^>]*>)/, `$1${await loadFont()}`);

export const svgToPng = async (svg: string, scale: number): Promise<Blob> => {
  const url = URL.createObjectURL(new Blob([await withFont(svg)], { type: 'image/svg+xml' }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('no canvas');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) =>
      canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('empty image'))), 'image/png')
    );
  } finally {
    URL.revokeObjectURL(url);
  }
};

export const pngToPdf = async (png: Blob, title: string): Promise<Blob> => {
  const { jsPDF } = await import('jspdf');
  const bitmap = await createImageBitmap(png);
  const ratio = bitmap.width / bitmap.height;
  const pdf = new jsPDF({ orientation: ratio >= 1 ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
  if (title) pdf.setProperties({ title });
  const page = { width: pdf.internal.pageSize.getWidth(), height: pdf.internal.pageSize.getHeight() };
  const margin = 15;
  const width = Math.min(page.width - margin * 2, (page.height - margin * 2) * ratio);
  const height = width / ratio;
  const bytes = new Uint8Array(await png.arrayBuffer());
  pdf.addImage(bytes, 'PNG', (page.width - width) / 2, (page.height - height) / 2, width, height, undefined, 'MEDIUM');
  return pdf.output('blob');
};

export const download = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const fileNameFrom = (title: string, fallback: string) =>
  title.trim().replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '-').slice(0, 80) || fallback;
