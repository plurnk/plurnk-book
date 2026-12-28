// Reader Edition 7" x 10" Vector Front Cover (prepended to _book/Practicing-Plurnk.pdf)
#let crimson = rgb("#7a1632")
#let ink = rgb("#141517")

#set page(
  width: 7in,
  height: 10in,
  margin: 0pt,
  fill: white,
)

#set text(font: "Libertinus Serif", fill: ink)

// Classic trade-book top accent bar
#place(
  top + left,
  rect(width: 100%, height: 40pt, fill: crimson),
)

#pad(x: 0.75in, top: 0.98in, bottom: 0.68in)[
  #set par(justify: false)
  #text(size: 11.5pt, tracking: 1.5pt, weight: "semibold", fill: crimson)[
    AGENTIC SYSTEMS & ARCHITECTURE
  ]
  #v(11pt)
  #line(length: 100%, stroke: 1.5pt + ink)
  #v(18pt)

  #text(size: 42pt, weight: "bold", tracking: -0.3pt)[Practicing Plurnk]
  #v(11pt)
  #text(size: 18pt, style: "italic", fill: luma(55))[
    Building Agentic Solutions with Plurnk
  ]

  #v(1fr)
  #align(center)[
    #image("hamster-woodcut.png", width: 74%)
  ]
  #v(0.55fr)

  #align(right)[
    #text(size: 9pt, style: "italic", fill: luma(100))[Syrian Hamster]
  ]
  #v(6pt)
  #line(length: 100%, stroke: 0.75pt + crimson)
  #v(13pt)

  #grid(
    columns: (1fr, auto),
    align: (left + bottom, right + bottom),
    text(size: 17pt, weight: "bold")[Matt Parrott],
    text(size: 11pt, style: "italic", fill: luma(70))[First Edition],
  )
]
