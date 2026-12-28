// Kindle / EPUB Front Cover (1600 x 2560 px at 300 PPI => 5.3333in x 8.5333in, exact 1:1.6 aspect ratio)
#let crimson = rgb("#7a1632")
#let ink = rgb("#141517")

#set page(
  width: 1600pt / 3,
  height: 2560pt / 3,
  margin: 0pt,
  fill: white,
)

#set text(font: "Libertinus Serif", fill: ink)

// Classic trade-book top accent bar
#place(
  top + left,
  rect(width: 100%, height: 34pt, fill: crimson),
)

#pad(x: 44pt, top: 62pt, bottom: 42pt)[
  #set par(justify: false)
  // Upper publisher / series overline
  #text(size: 10.5pt, tracking: 1.4pt, weight: "semibold", fill: crimson)[
    AGENTIC SYSTEMS & ARCHITECTURE
  ]
  #v(10pt)
  #line(length: 100%, stroke: 1.5pt + ink)
  #v(16pt)

  // Title & Subtitle
  #text(size: 38pt, weight: "bold", tracking: -0.3pt)[Practicing Plurnk]
  #v(10pt)
  #text(size: 16.5pt, style: "italic", fill: luma(55))[
    Building Agentic Solutions with Plurnk
  ]

  // Wood-engraved Syrian hamster centerpiece
  #v(1fr)
  #align(center)[
    #image("hamster-woodcut.png", width: 78%)
  ]
  #v(0.55fr)

  // Animal caption whisper in classic Dover-engraving tradition
  #align(right)[
    #text(size: 8.5pt, style: "italic", fill: luma(100))[Syrian Hamster]
  ]
  #v(6pt)
  #line(length: 100%, stroke: 0.75pt + crimson)
  #v(12pt)

  // Author & Edition footer (Free-ISBN KDP compliant: no custom publisher imprint)
  #grid(
    columns: (1fr, auto),
    align: (left + bottom, right + bottom),
    text(size: 16pt, weight: "bold")[Matt Parrott],
    text(size: 10.5pt, style: "italic", fill: luma(70))[First Edition],
  )
]
