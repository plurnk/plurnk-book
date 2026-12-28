// Parameterized Amazon KDP 7" x 10" Case-Laminate Hardcover Wrap Cover (White Paper)
// Exact KDP metric geometry: 15mm outer wrap, 182.8mm x 260mm cover boards, 10mm spine hinges,
// and (pages * 0.0572mm + 4.8mm) spine width => 16.169" x 11.417" at 180 pages.
// Compile via: quarto typst compile --input pages=180 cover/kdp-hardcover-cover.typ _book/Practicing-Plurnk-KDP-Hardcover-Cover.pdf
#let page-count = int(sys.inputs.at("pages", default: "180"))
#let show-guides = sys.inputs.at("show-guides", default: "false") == "true"

#let wrap = 15mm
#let board-w = 182.8mm
#let board-h = 260mm
#let hinge-w = 10mm
#let spine-w = (page-count * 0.0572mm) + 4.8mm
#let total-w = wrap + board-w + spine-w + board-w + wrap
#let total-h = wrap + board-h + wrap

#let crimson = rgb("#7a1632")
#let ink = rgb("#141517")

#set page(
  width: total-w,
  height: total-h,
  margin: 0pt,
  fill: white,
)

#set text(font: "Libertinus Serif", fill: ink)

// Continuous top crimson bar across back + spine + front (extending full 15mm top & side wrap)
#place(
  top + left,
  rect(width: total-w, height: wrap + 0.48in, fill: crimson),
)

// ==================== BACK COVER BOARD PANEL (LEFT) ====================
// Rightmost 10mm (0.394") of back board is the flexible spine hinge; keep all text & barcode left of it.
#place(
  top + left,
  dx: wrap,
  dy: wrap,
  block(width: board-w, height: board-h)[
    #pad(left: 0.65in, right: hinge-w + 0.42in, top: 0.90in, bottom: 0.60in)[
      #set par(justify: true, leading: 0.58em)
      #text(size: 13.5pt, weight: "bold", fill: crimson)[
        Models deserve an operating environment built for stochastic intelligence—not a chatbot bolted onto a 1970s shell.
      ]
      #v(12pt)
      #text(size: 10.2pt)[
        First-generation agent harnesses treat language models like forgetful chatbots: append every tool output to a sprawling transcript until context overflows, then freeze the loop while an external compactor summarizes away ninety percent of working memory.
      ]
      #v(8pt)
      #text(size: 10.2pt)[
        _Practicing Plurnk_ is the complete guide to *Plurnk*—an open-source agentic operating environment and virtual machine built around one Plan 9-inspired URI namespace, six bulk pattern dialects, and self-curated *Perpetual Context*. Moving from virtual-machine fundamentals and daily Linux workbench fluency to full-stack production architecture around *Funishments*, this book shows you how to build calm, durable agentic software without vendor lock-in.
      ]
      #v(12pt)
      #set par(justify: false, leading: 0.52em)
      #set list(marker: text(fill: crimson, weight: "bold")[•], indent: 0.1in, body-indent: 0.08in)
      #text(size: 9.6pt)[
        - Replace lossy transcript compaction with model-owned `note` and `log:///` curation
        - Wield `plurnk` across Unix pipelines (`fd 3`/`fd 4`), Plurnk Term, Web, and editors
        - Package hundred-megabyte illustrated *Deep Skills* with EXIF metadata and zero vector-RAG infrastructure
        - Enforce OAuth 2.1, Workload Authorization Grants, and monotonic capability scopes
        - Architect lazy multi-actor applications over `/acp`, narrow `/mcp` tools, and `/notifications` SSE
      ]

      #v(1fr)
      #line(length: 100%, stroke: 0.6pt + luma(180))
      #v(10pt)
      #grid(
        columns: (1fr, 2.1in),
        column-gutter: 0.22in,
        align: (left + bottom, right + bottom),
        [
          #text(size: 9pt)[
            *Matt Parrott* is the creator of Plurnk and founder of PossumTech Laboratories. Proceeds from this edition support open-source Plurnk development (`github.com/plurnk`).
          ]
          #v(6pt)
          #text(size: 8.5pt, fill: luma(95))[
            COMPUTERS / Artificial Intelligence & Software Architecture
          ]
        ],
        // Clear 2.0" x 1.2" white ISBN barcode zone (>= 0.25" left of hinge and >= 0.375" above bottom board edge)
        rect(
          width: 2.0in,
          height: 1.2in,
          fill: white,
          stroke: if show-guides { 0.4pt + luma(210) } else { none },
        )[
          #if show-guides {
            align(center + horizon)[
              #text(size: 7.5pt, fill: luma(160))[ISBN BARCODE ZONE]
            ]
          }
        ],
      )
    ]
  ],
)

// ==================== SPINE PANEL (CENTER) ====================
// KDP Hardcover spans 75-550 pages; spine safe area has 0.0625" margin on each side.
#if page-count >= 75 {
  place(
    top + left,
    dx: wrap + board-w,
    dy: wrap + 0.48in,
    block(width: spine-w, height: board-h - 0.48in)[
      #pad(x: 0.0625in)[
        #align(center + horizon)[
          #rotate(90deg, reflow: true)[
            #box(width: board-h - 1.6in)[
              #grid(
                columns: (auto, 1fr, auto),
                align: (left + horizon, center + horizon, right + horizon),
                text(size: 10.5pt, weight: "bold")[Practicing Plurnk],
                [],
                text(size: 9.5pt)[Matt Parrott],
              )
            ]
          ]
        ]
      ]
    ],
  )
}

// ==================== FRONT COVER BOARD PANEL (RIGHT) ====================
// Leftmost 10mm (0.394") of front board is the flexible spine hinge; center visual layout cleanly right of it.
#place(
  top + left,
  dx: wrap + board-w + spine-w,
  dy: wrap,
  block(width: board-w, height: board-h)[
    #pad(left: hinge-w + 0.48in, right: 0.62in, top: 0.90in, bottom: 0.60in)[
      #set par(justify: false)
      #text(size: 11pt, tracking: 1.5pt, weight: "semibold", fill: crimson)[
        AGENTIC SYSTEMS & ARCHITECTURE
      ]
      #v(10pt)
      #line(length: 100%, stroke: 1.6pt + ink)
      #v(18pt)

      #text(size: 42pt, weight: "bold", tracking: -0.3pt)[Practicing Plurnk]
      #v(10pt)
      #text(size: 18pt, style: "italic", fill: luma(55))[
        Building Agentic Solutions with Plurnk
      ]

      #v(1fr)
      #align(center)[
        #image("hamster-woodcut.png", width: 4.3in)
      ]
      #v(0.55fr)

      #align(right)[
        #text(size: 9pt, style: "italic", fill: luma(100))[Syrian Hamster]
      ]
      #v(6pt)
      #line(length: 100%, stroke: 0.8pt + crimson)
      #v(14pt)

      #grid(
        columns: (1fr, auto),
        align: (left + bottom, right + bottom),
        text(size: 17pt, weight: "bold")[Matt Parrott],
        text(size: 11pt, style: "italic", fill: luma(70))[First Edition],
      )
    ]
  ],
)
