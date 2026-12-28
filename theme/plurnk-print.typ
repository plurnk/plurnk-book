// KDP 7" x 10" No-Bleed B&W Trade Technical Book Typography
#set text(
  font: "Libertinus Serif",
  size: 10pt,
)

#show raw: set text(
  font: "DejaVu Sans Mono",
  size: 8.3pt,
)

#show raw.where(block: true): block.with(
  fill: luma(246),
  stroke: 0.5pt + luma(205),
  inset: 8pt,
  radius: 2.5pt,
  width: 100%,
)

#show terms: block.with(above: 0.65em, below: 1em)
