import { Fragment } from "react";

/**
 * A title that breaks well on every width: after its colon or its only comma first, never inside "al-Qibli" or "Anak-Anak",
 * and its last two words stay together, so no line ends in one lonely word.
 */
export function Title({ children }: { children: string }) {
  const parts = [/(?<=[:;?!])\s+/, /(?<=,)\s+/].map((at) => children.split(at)).find((p) => p.length === 2) ?? [
    children,
  ];
  return parts.map((part, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      {parts.length > 1 ? (
        <span style={{ display: "inline-block" }}>
          <Words last={i === parts.length - 1}>{part}</Words>
        </span>
      ) : (
        <Words last>{part}</Words>
      )}
    </Fragment>
  ));
}

function Words({ children, last }: { children: string; last: boolean }) {
  const words = children.split(/\s+/);
  const end = words.slice(-2).join(" ");
  const together = last && words.length > 3 && end.length <= 20;
  const pieces = together ? [...words.slice(0, -2), end] : words;
  return pieces.map((piece, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      {/[-\s]/.test(piece) ? <span className="u">{piece}</span> : piece}
    </Fragment>
  ));
}
