// O'Reilly classic trade trim (7 in x 9.1875 in) with binding-aware margins
#set page(
  width: 7in,
  height: 9.1875in,
  margin: (
    inside: 0.9in,
    outside: 0.7in,
    top: 0.85in,
    bottom: 0.9in,
  ),
  numbering: "1",
)

#set text(
  font: "Libertinus Serif",
  size: 10pt,
)

#show raw: set text(
  font: "DejaVu Sans Mono",
  size: 8.5pt,
)

#show raw.where(block: true): block.with(
  fill: luma(246),
  stroke: 0.5pt + luma(215),
  inset: 8pt,
  radius: 3pt,
  width: 100%,
)

#show terms: block.with(above: 0.65em, below: 1em)

#show heading.where(level: 1): it => {
  it
}
