import * as pw from "playwright";
import { readFileSync } from "node:fs";
const js = readFileSync("ci-probe/out.js", "utf8");
const M = "ControlOrMeta+a";
const all = p => p.locator("#e").press(M);
const triple = sel => p => p.locator(sel).click({ clickCount: 3, position: { x: 8, y: 8 } });
const contents = p => p.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.getElementById("e")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); });
const cases = [
  ["Ctrl+A plain", "Hello world", all],
  ["Ctrl+A nested", "Hello, <b>World</b>!", all],
  ["Ctrl+A paragraphs", "<p>one</p><p>two</p>", all],
  ["Ctrl+A ends with <br>", "one<br>two<br><br>", all],
  ["Ctrl+A ends with empty line", "one<div><br></div>", all],
  ["Ctrl+A ends with image", "one<img width=20 height=20>", all],
  ["triple click plain", "Hello world", triple("#e")],
  ["triple click nested", "Hello, <b>World</b>!", triple("#e")],
  ["triple click 1st paragraph", "<p>one</p><p>two</p>", triple("#e p:first-child")],
  ["triple click 2nd paragraph", "<p>one</p><p>two</p>", triple("#e p + p")],
  ["triple click line before <br>", "one<br>two", triple("#e")],
  ["type a, Enter, Enter (caret on empty line)", "", async p => { await p.locator("#e").focus(); await p.keyboard.type("abc"); await p.keyboard.press("Enter"); await p.keyboard.press("Enter"); }],
  ["type abc, Shift+Enter", "", async p => { await p.locator("#e").focus(); await p.keyboard.type("abc"); await p.keyboard.press("Shift+Enter"); }],
  ["two paragraphs typed, ArrowUp to empty line", "", async p => { await p.locator("#e").focus(); for (const k of ["a", "b", "Enter", "Enter", "c", "ArrowUp"]) await p.keyboard.press(k); }],
  ["click empty line", "<p>one</p><p id=x><br></p><p>two</p>", p => p.locator("#x").click()],
  ["focus empty", "", p => p.locator("#e").focus()],
  ["type and delete all", "", async p => { await p.locator("#e").focus(); await p.keyboard.type("a"); await p.keyboard.press("Backspace"); }],
  ["End after image", "one<img width=20 height=20>", async p => { await p.locator("#e").focus(); await p.keyboard.press("End"); }],
  ["selectNodeContents plain", "Hello world", contents],
  ["selectNodeContents nested", "Hello, <b>World</b>!", contents],
];
let wrong = 0;
for (const b of ["chromium", "firefox", "webkit"]) {
  const br = await pw[b].launch();
  console.log(`\n=== ${b} ${br.version()}`);
  for (const [name, html, act] of cases) {
    const p = await br.newPage();
    await p.setContent(`<!doctype html><style>p{margin:0}#e{font:20px monospace;min-height:30px}</style><div id="e" contenteditable="true">${html}</div><p id="s">sibling</p>`);
    await p.addScriptTag({ content: js });
    await act(p);
    await p.waitForTimeout(150);
    const r = await p.evaluate(() => read());
    const mark = r.before === r.after ? "same   " : "DIFFERS";
    console.log(`${mark} ${name}\n    html ${r.html}\n    range ${r.range} text ${JSON.stringify(r.text)}\n    before ${r.before} | after ${r.after}`);
    const [, s, e] = r.after.match(/(\S+),(\S+)$/);
    if (s !== "NaN" && e - s !== r.text.length) { wrong++; console.log("    WRONG LENGTH"); }
    await p.evaluate(() => roundtrip());
    await p.waitForTimeout(100);
    const t = await p.evaluate(() => read());
    console.log(`    write back: ${t.range} | after ${t.after}`);
    await p.close();
  }
  await br.close();
}
process.exit(wrong ? 1 : 0);
