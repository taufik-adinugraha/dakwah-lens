import { closeTanwin } from "../arabic";

/**
 * The words of a reading as plain text, for WhatsApp or a document. They are read from the page, so that a long text
 * is not sent twice: what the page added itself (`data-tambahan`) is left out, and what it changed for the eye (the
 * open tanwin, spaces that hold two words together) is turned back.
 */
const BLOCK = "p,h1,h2,h3,h4,li,ul,ol,pre,blockquote,figure,figcaption,section,article,div,details,summary,cite,table,hr";
const isBlock = (node: Node): node is Element => node.nodeType === 1 && (node as Element).matches(BLOCK);

function words(nodes: Node[]): string {
  const read = (node: Node): string =>
    node.nodeType === 3
      ? (node.nodeValue ?? "")
      : node.nodeName === "BR"
        ? "\n"
        : [...node.childNodes].map(read).join("");
  return closeTanwin(nodes.map(read).join(""))
    .replace(/\u00A0/g, " ")
    .replace(/[ \t]*\n[ \t]*/g, "\n")
    .trim();
}

export function copyText(root: Element): string {
  const out: string[] = [];
  const walk = (el: Element) => {
    let run: Node[] = [];
    const end = () => {
      const text = words(run);
      if (text) out.push(text);
      run = [];
    };
    for (const node of el.childNodes) {
      if (!isBlock(node)) {
        run.push(node);
        continue;
      }
      end();
      if (node.hasAttribute("data-tambahan")) continue;
      if (node.matches("ul,ol")) out.push(list(node));
      else walk(node);
    }
    end();
  };
  const list = (el: Element) => {
    const first = Number(el.getAttribute("start") ?? 1);
    return [...el.children]
      .map((item, i) => `${el.nodeName === "OL" ? `${first + i}.` : "-"} ${copyText(item).replace(/\n\n/g, "\n")}`)
      .join("\n");
  };
  walk(root);
  return out.join("\n\n");
}
