import type { Page } from '@playwright/test';

const MIN_TOUCH = 40; // px, cho điện thoại / máy tính bảng
const MIN_FONT = 13; // px

interface Findings {
  overflow: string[];
  smallText: string[];
  smallTargets: string[];
}

export async function audit(page: Page, label: string, width: number): Promise<Findings> {
  const res = await page.evaluate(
    ({ width, MIN_TOUCH, MIN_FONT }) => {
      const out = { overflow: [] as string[], smallText: [] as string[], smallTargets: [] as string[] };
      const doc = document.documentElement;
      if (doc.scrollWidth > window.innerWidth + 1) {
        out.overflow.push(`trang rộng ${doc.scrollWidth}px > viewport ${window.innerWidth}px`);
      }
      const desc = (el: Element) => {
        const id = el.id ? `#${el.id}` : '';
        const cls = typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).join('.') : '';
        return `${el.tagName.toLowerCase()}${id}${cls}`.slice(0, 80);
      };
      const insideScroller = (el: Element) => {
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          const ox = getComputedStyle(p).overflowX;
          if ((ox === 'auto' || ox === 'scroll') && p.scrollWidth > p.clientWidth) return true;
        }
        return false;
      };
      for (const el of Array.from(document.body.querySelectorAll('*'))) {
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.right > window.innerWidth + 1 && !insideScroller(el)) {
          out.overflow.push(`${desc(el)} vượt phải ${Math.round(r.right - window.innerWidth)}px`);
        }
        const hasOwnText = Array.from(el.childNodes).some(
          (n) => n.nodeType === 3 && (n.textContent ?? '').trim().length > 0,
        );
        if (hasOwnText && !el.matches('sub, sup') && parseFloat(cs.fontSize) < MIN_FONT) {
          out.smallText.push(`${desc(el)} ${cs.fontSize} "${(el.textContent ?? '').trim().slice(0, 25)}"`);
        }
        if (width < 1024 && el.matches('button, a[href], input:not([type=hidden]), select, textarea, [role=button]')) {
          const isCheck = el instanceof HTMLInputElement && (el.type === 'radio' || el.type === 'checkbox');
          if (isCheck) {
            // Hộp chọn nhỏ vẫn ổn nếu nhãn bao quanh đủ lớn
            const lab = el.closest('label');
            const lr = lab?.getBoundingClientRect();
            if (!lr || lr.height < MIN_TOUCH) out.smallTargets.push(`${desc(el)} nhãn cao ${Math.round(lr?.height ?? 0)}px`);
          } else if (r.height < MIN_TOUCH || r.width < MIN_TOUCH - 8) {
            out.smallTargets.push(
              `${desc(el)} ${Math.round(r.width)}x${Math.round(r.height)} "${(el.textContent ?? '').trim().slice(0, 20)}"`,
            );
          }
        }
      }
      return out;
    },
    { width, MIN_TOUCH, MIN_FONT },
  );
  const uniq = (a: string[]) => Array.from(new Set(a));
  const f: Findings = { overflow: uniq(res.overflow), smallText: uniq(res.smallText), smallTargets: uniq(res.smallTargets) };
  if (process.env.REPORT && (f.smallText.length || f.smallTargets.length)) {
    console.log(`\n[${label}] chữ nhỏ: ${f.smallText.length}, vùng chạm nhỏ: ${f.smallTargets.length}`);
    for (const s of f.smallText.slice(0, 8)) console.log(`   chữ: ${s}`);
    for (const s of f.smallTargets.slice(0, 8)) console.log(`   chạm: ${s}`);
  }
  return f;
}

