import { createRoot, flush } from "solid-js";
import { createSelection as after } from "../packages/selection/src/index.ts";
import { createSelection as before } from "../packages/selection/src/before.ts";
const w = window as any;
createRoot(() => {
  const [b] = before();
  const [a, set] = after();
  flush();
  const name = (n: Node | null) =>
    n === null ? "null" : n instanceof Text ? `#text"${n.data}"` : `<${n.nodeName.toLowerCase()}${(n as any).id ? "#" + (n as any).id : ""}>`;
  w.read = () => {
    flush();
    const s = getSelection()!;
    const r = s.rangeCount ? s.getRangeAt(0) : null;
    const f = (x: any) => `${name(x[0])} ${x[1]},${x[2]}`;
    return {
      range: r ? `${name(r.startContainer)}:${r.startOffset} -> ${name(r.endContainer)}:${r.endOffset}` : "none",
      text: r?.toString(),
      html: document.getElementById("e")!.innerHTML,
      before: f(b()),
      after: f(a()),
    };
  };
  w.roundtrip = () => { flush(); set([...a()] as any); flush(); };
});
