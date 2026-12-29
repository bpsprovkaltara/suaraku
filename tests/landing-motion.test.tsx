import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "bun:test";

import { group, inView, MotionRoot, rise, Swap, Words } from "@/presentation/components/landing/motion";

describe("gerak halaman depan", () => {
  it("memecah kalimat menjadi kata bergerak, tetapi pembaca layar membaca kalimat utuh", () => {
    const html = renderToStaticMarkup(
      <MotionRoot>
        <h1>
          <Words text="Suara kecil pun sampai." />
        </h1>
      </MotionRoot>,
    );
    expect(html).toContain('<span class="sr-only">Suara kecil pun sampai.</span>');
    expect(html).toContain('aria-hidden="true"');
    expect(html.match(/class="inline-block"/g)).toHaveLength(4);
  });

  it("menampilkan satu isi saja pada pergantian, berupa span atau div", () => {
    const inline = renderToStaticMarkup(
      <MotionRoot>
        <Swap id="a">Boleh tanpa nama.</Swap>
      </MotionRoot>,
    );
    expect(inline).toMatch(/^<span class="grid"><span class="block \[grid-area:1\/1\]"[^>]*>Boleh tanpa nama\.<\/span><\/span>$/);
    const block = renderToStaticMarkup(
      <MotionRoot>
        <Swap id={1} block>
          <p>Balasan</p>
        </Swap>
      </MotionRoot>,
    );
    expect(block).toMatch(/^<div class="grid"><div class="block \[grid-area:1\/1\]"[^>]*><p>Balasan<\/p><\/div><\/div>$/);
  });

  it("bab muncul sekali saat terlihat, anak-anaknya bergiliran", () => {
    expect(inView(0.2)).toEqual({ initial: "hidden", whileInView: "show", viewport: { once: true, amount: 0.2 } });
    expect(group(0.1, 0.2).show).toEqual({ transition: { staggerChildren: 0.1, delayChildren: 0.2 } });
    expect(rise.hidden).toEqual({ opacity: 0, y: 28 });
  });
});
