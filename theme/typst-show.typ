// KDP 7" x 10" No-Bleed B&W Trade Book Layout for Practicing Plurnk
// Overrides Quarto's default orange-book typst-show.typ partial cleanly.

#let front-matter-state = state("plurnk-front-matter", true)
#let appendix-state = state("appendix-state", none)
#let part-state = state("plurnk-part-state", none)
#let part-counter = counter("plurnk-part-counter")
#let index-kind = "plurnk_index_entry"

// Recto break that brackets skipped even (verso) pages so running headers/folios are suppressed
#let recto-break() = {
  [#metadata("pre-odd") <plurnk-pre-odd>]
  pagebreak(to: "odd")
  [#metadata("post-odd") <plurnk-post-odd>]
}

#let is-skipped-verso(phys) = {
  if calc.odd(phys) { return false }
  let pres = query(<plurnk-pre-odd>)
  let posts = query(<plurnk-post-odd>)
  for i in range(calc.min(pres.len(), posts.len())) {
    let p1 = pres.at(i).location().page()
    let y1 = pres.at(i).location().position().y
    let p2 = posts.at(i).location().page()
    if p2 == phys + 1 and (p1 == phys - 1 or (p1 == phys and y1 <= 0.86in)) {
      return true
    }
  }
  false
}

// Hidden index anchor emitted by theme/kdp-index.lua
#let plurnk-idx(term) = place(hide(figure(
  [],
  caption: [#term],
  numbering: none,
  outlined: false,
  kind: index-kind,
)))

#let idx-content-text(c) = {
  if type(c) == str { return c }
  if c.has("text") { return c.text }
  if c.has("children") { return c.children.map(idx-content-text).join("") }
  if c.has("body") { return idx-content-text(c.body) }
  ""
}

#let collapse-pages(nums) = {
  if nums.len() == 0 { return () }
  let groups = ()
  let start = nums.first()
  let prev = start
  for n in nums.slice(1) {
    if n == prev + 1 {
      prev = n
    } else {
      groups.push((start, prev))
      start = n
      prev = n
    }
  }
  groups.push((start, prev))
  groups.map(g => {
    let (a, b) = g
    if a == b { str(a) } else if b == a + 1 { str(a) + ", " + str(b) } else { str(a) + "–" + str(b) }
  })
}

#let plurnk-render-index() = {
  heading(level: 1, numbering: none)[Index]
  context {
    let items = query(figure.where(kind: index-kind))
    if items.len() == 0 { return }
    let map = (:)
    for el in items {
      if front-matter-state.at(el.location()) { continue }
      let term = idx-content-text(el.caption).trim()
      if term == "" { continue }
      let pg = counter(page).at(el.location()).first()
      let existing = map.at(term, default: ())
      if not existing.contains(pg) {
        existing.push(pg)
        map.insert(term, existing)
      }
    }
    let keys = map.keys().sorted(key: k => lower(k))
    if keys.len() == 0 { return }

    set par(first-line-indent: 0em, justify: false, leading: 0.48em, spacing: 0.42em)
    set text(size: 8.6pt)

    columns(2, gutter: 0.32in)[
      #let current-letter = ""
      #for k in keys {
        let ch = upper(k.first())
        let group = if ch >= "A" and ch <= "Z" { ch } else { "Symbols" }
        if group != current-letter {
          current-letter = group
          v(0.75em, weak: true)
          block(breakable: false, below: 0.35em)[
            #text(size: 10.5pt, weight: "bold")[#current-letter]
            #v(2pt)
            #line(length: 100%, stroke: 0.5pt + luma(140))
          ]
        }
        let pgs = map.at(k).sorted()
        let label-str = collapse-pages(pgs).join(", ")
        block(
          inset: (left: 0.9em),
          [#h(-0.9em)#k, #label-str],
        )
      }
    ]
  }
}

// Part divider page (No-Bleed, B&W-POD crisp, resets logical page 1 at Part I)
#let part(title) = {
  recto-break()
  let title-str = idx-content-text(title).trim()
  if title-str == "Plurnky Principles" {
    front-matter-state.update(false)
    counter(page).update(1)
  }
  part-counter.step()
  part-state.update(title-str)
  [#metadata("part") <plurnk-part-marker>]
  context {
    let pnum = part-counter.get().first()
    let roman = numbering("I", pnum)
    set par(first-line-indent: 0em, justify: false)
    v(0.85in)
    text(size: 11pt, weight: "semibold", tracking: 2pt, fill: luma(70))[PART #roman]
    v(0.14in)
    text(size: 26pt, weight: "bold")[#title]
    v(0.18in)
    line(length: 100%, stroke: 1.4pt + black)
    v(0.45in)

    // Mini Table of Contents for chapters belonging to this Part
    let all-h1 = query(heading.where(level: 1))
    let my-page = here().page()
    let entries = ()
    for item in all-h1 {
      if item.location().page() > my-page {
        let h-part = part-state.at(item.location())
        let h-app = appendix-state.at(item.location())
        if h-part == title-str and h-app == none and item.numbering != none {
          entries.push(item)
        }
      }
    }
    set text(size: 10pt)
    for item in entries {
      let cnum = counter(heading).at(item.location()).first()
      let pg = counter(page).at(item.location()).first()
      block(below: 0.65em)[
        #grid(
          columns: (0.45in, 1fr, auto),
          align: (left, left, right),
          text(weight: "bold")[#cnum.],
          [
            #link(item.location(), text(weight: "bold")[#item.body])
            #box(width: 1fr, repeat(gap: 3.5pt)[.])
          ],
          [#h(4pt)#link(item.location(), str(pg))],
        )
      ]
    }
  }
}

// Appendices wrapper invoked by Quarto's orange-book.lua
#let appendices(title, doc, hide-parent: false) = {
  counter(heading).update(0)
  appendix-state.update(title)
  part-state.update(none)
  set figure(numbering: num => numbering("A.1", counter(heading).get().first(), num))
  set math.equation(numbering: num => numbering("(A.1)", counter(heading).get().first(), num))
  set heading(
    numbering: (..nums) => {
      let vals = nums.pos()
      if vals.len() == 1 { numbering("A.", ..vals) }
      else if vals.len() <= 4 { numbering("A.1", ..vals) }
    },
  )
  show heading.where(level: 1): set heading(supplement: [Appendix])
  doc
}

#let kdp-book(
  title: [],
  subtitle: none,
  author: "Matt Parrott",
  lang: "en",
  outline-depth: 2,
  supplement-chapter: "Chapter",
  doc,
) = {
  set document(title: title, author: author)
  set text(font: "Libertinus Serif", size: 10pt, lang: lang, fill: black)
  set par(leading: 0.56em, justify: true)
  set list(marker: ([•], [–], [◦]))
  set enum(numbering: "1.a.i.")

  // Print-crisp black links and cross-references (100% density on B&W POD presses, still clickable in PDF)
  show link: set text(fill: black)
  show ref: set text(fill: black)

  set figure(
    gap: 1.1em,
    numbering: num => numbering("1.1", counter(heading).get().first(), num),
  )
  show figure: set align(center)
  show figure: set block(spacing: 1.25em)
  show figure.where(caption: none): set figure(outlined: false)
  show table: set text(size: 9pt)

  // Exact Amazon KDP 7" x 10" trade trim (supported on both KDP Paperback & Hardcover), No-Bleed margins
  set page(
    width: 7in,
    height: 10in,
    margin: (
      inside: 0.9in,
      outside: 0.75in,
      top: 0.85in,
      bottom: 0.85in,
    ),
    numbering: none,
    header: context {
      let phys = here().page()
      if phys <= 2 { return }
      if is-skipped-verso(phys) { return }
      if query(<plurnk-part-marker>).any(m => m.location().page() == phys) { return }
      let h1s = query(heading.where(level: 1))
      if h1s.any(h => h.location().page() == phys) { return }

      let is-front = front-matter-state.at(here())
      let log-pg = counter(page).at(here()).first()
      let pg-str = if is-front { numbering("i", log-pg) } else { str(log-pg) }
      let odd = calc.odd(phys)
      let app = appendix-state.at(here())

      set text(size: 8.8pt, fill: luma(45))
      if is-front {
        let prev-h1 = query(selector(heading.where(level: 1)).before(here()))
        let label = if prev-h1 != () { prev-h1.last().body } else { [Contents] }
        box(width: 100%, inset: (bottom: 4.5pt), stroke: (bottom: 0.4pt + luma(140)))[
          #if odd [
            #emph(label) #h(1fr) #pg-str
          ] else [
            #pg-str #h(1fr) #emph(title)
          ]
        ]
      } else if odd {
        let prev-h2 = query(selector(heading.where(level: 2)).before(here()))
        let prev-h1 = query(selector(heading.where(level: 1)).before(here()))
        let c-arr = counter(heading).at(here())
        let sec-label = if prev-h2 != () and c-arr.len() >= 2 and c-arr.at(1) > 0 and prev-h1 != () and prev-h1.last().numbering != none {
          let fmt = if app != none { "A.1" } else { "1.1" }
          [#numbering(fmt, ..c-arr.slice(0, 2)) #h(0.4em) #prev-h2.last().body]
        } else if prev-h1 != () {
          prev-h1.last().body
        } else {
          title
        }
        box(width: 100%, inset: (bottom: 4.5pt), stroke: (bottom: 0.4pt + luma(140)))[
          #emph(sec-label) #h(1fr) #pg-str
        ]
      } else {
        let prev-h1 = query(selector(heading.where(level: 1)).before(here()))
        let c1 = counter(heading).at(here()).first()
        let ch-label = if prev-h1 != () and prev-h1.last().numbering != none and c1 > 0 {
          if app != none {
            [Appendix #numbering("A", c1). #prev-h1.last().body]
          } else {
            [#supplement-chapter #c1. #prev-h1.last().body]
          }
        } else if prev-h1 != () {
          prev-h1.last().body
        } else {
          title
        }
        box(width: 100%, inset: (bottom: 4.5pt), stroke: (bottom: 0.4pt + luma(140)))[
          #pg-str #h(1fr) #strong(ch-label)
        ]
      }
    },
    footer: context {
      let phys = here().page()
      if phys <= 2 { return }
      if is-skipped-verso(phys) { return }
      if query(<plurnk-part-marker>).any(m => m.location().page() == phys) { return }
      let h1s = query(heading.where(level: 1))
      if h1s.any(h => h.location().page() == phys) {
        let is-front = front-matter-state.at(here())
        let log-pg = counter(page).at(here()).first()
        let pg-str = if is-front { numbering("i", log-pg) } else { str(log-pg) }
        align(center, text(size: 9pt, fill: luma(45))[#pg-str])
      }
    },
  )

  set heading(
    hanging-indent: 0pt,
    numbering: (..nums) => {
      let vals = nums.pos()
      if vals.len() == 1 { numbering("1.", ..vals) }
      else if vals.len() <= 4 { numbering("1.1", ..vals) }
    },
  )
  show heading.where(level: 1): set heading(supplement: supplement-chapter)

  show heading: it => {
    if it.level == 1 {
      recto-break()
      counter(figure.where(kind: image)).update(0)
      counter(figure.where(kind: table)).update(0)
      counter(math.equation).update(0)
      set par(first-line-indent: 0em, justify: false)
      v(0.25in)
      context {
        let app = appendix-state.at(here())
        let c1 = counter(heading).at(here()).first()
        if it.numbering != none and c1 > 0 {
          let eyebrow = if app != none {
            [APPENDIX #numbering("A", c1)]
          } else {
            [#upper(supplement-chapter) #c1]
          }
          text(size: 10pt, weight: "semibold", tracking: 1.6pt, fill: luma(75))[#eyebrow]
          v(0.08in)
        }
      }
      text(size: 21pt, weight: "bold", hyphenate: false)[#it.body]
      v(0.12in)
      line(length: 100%, stroke: 1.1pt + black)
      v(0.28in)
    } else if it.level == 2 {
      set par(first-line-indent: 0em, justify: false)
      v(1.2em, weak: true)
      block(breakable: false, below: 0.65em)[
        #text(size: 13.5pt, weight: "bold")[
          #if it.numbering != none {
            context counter(heading).display(it.numbering)
            h(0.45em)
          }
          #it.body
        ]
      ]
    } else if it.level == 3 {
      set par(first-line-indent: 0em, justify: false)
      v(1.0em, weak: true)
      block(breakable: false, below: 0.5em)[
        #text(size: 11.2pt, weight: "bold")[
          #if it.numbering != none {
            context counter(heading).display(it.numbering)
            h(0.4em)
          }
          #it.body
        ]
      ]
    } else {
      it
    }
  }

  // ==================== PAGE i: INTERIOR TITLE PAGE (RECTO) ====================
  page(header: none, footer: none)[
    #set par(first-line-indent: 0em, justify: false)
    #v(0.35in)
    #text(size: 9.5pt, tracking: 1.5pt, weight: "semibold", fill: luma(80))[
      AGENTIC SYSTEMS & ARCHITECTURE
    ]
    #v(8pt)
    #line(length: 100%, stroke: 1.4pt + black)
    #v(0.32in)
    #text(size: 30pt, weight: "bold")[#title]
    #if subtitle != none [
      #v(0.12in)
      #text(size: 15pt, style: "italic", fill: luma(55))[#subtitle]
    ]
    #v(1fr)
    #align(center)[
      #image("cover/hamster-woodcut.png", width: 2.5in)
    ]
    #v(0.8fr)
    #line(length: 100%, stroke: 0.6pt + luma(140))
    #v(10pt)
    #grid(
      columns: (1fr, auto),
      align: (left + bottom, right + bottom),
      text(size: 13.5pt, weight: "bold")[#author],
      text(size: 10pt, style: "italic", fill: luma(65))[PossumTech Press],
    )
  ]

  // ==================== PAGE ii: COPYRIGHT & DISCLAIMERS (VERSO) ====================
  page(header: none, footer: none)[
    #set par(first-line-indent: 0em, justify: true, leading: 0.5em, spacing: 0.75em)
    #set text(size: 8.5pt, fill: luma(35))
    #v(1fr)
    #text(size: 10pt, weight: "bold", fill: black)[Practicing Plurnk: Building Agentic Solutions with Plurnk] \
    by *#author*

    Copyright © 2027 Matt Parrott. Commercial print and eBook edition rights reserved. \
    Published by PossumTech Laboratories, LLC (*PossumTech Press*). \
    First Edition (aligned with Plurnk v14.6).

    *Open-Source Dual License:* The online manuscript prose, diagrams, and illustrations at `https://github.com/plurnk/plurnk-book` are licensed under Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International (`CC BY-NC-ND 4.0`). All code listings, configuration snippets, and build scripts are licensed under the `MIT License`.

    *Trademarks & Non-Affiliation Notice:* Plurnk and Funishments are projects of PossumTech Laboratories, LLC. Unix is a registered trademark of The Open Group. Linux is the registered trademark of Linus Torvalds in the U.S. and other countries. Scouting America, Scouts BSA, Eagle Scout, Totin' Chip, Firem'n Chit, and Merit Badge titles are trademarks or registered trademarks of Scouting America. Roblox and Robux are registered trademarks of Roblox Corporation. All other product, company, and model names mentioned herein may be trademarks of their respective owners. This book is an independent technical publication and is neither affiliated with, sponsored by, nor endorsed by Scouting America, Roblox Corporation, or any other third-party trademark holder.

    *Disclaimer of Warranty & Limitation of Liability:* While every precaution has been taken in the preparation of this book, the author and publisher make no representations or warranties with respect to the accuracy or completeness of the contents and specifically disclaim any implied warranties of merchantability or fitness for a particular purpose. Neither the author nor the publisher shall be liable for any loss of profit or any other commercial damages resulting from the use of the information or code contained herein.

    *Source Repository & Errata:* `https://github.com/plurnk/plurnk-book`
  ]

  // ==================== PAGES iii+: TABLE OF CONTENTS ====================
  {
    set par(first-line-indent: 0em, justify: false)
    show outline.entry: it => {
      let loc = it.element.location()
      let is-front = front-matter-state.at(loc)
      let app = appendix-state.at(loc)
      let c-arr = counter(heading).at(loc)
      let log-pg = counter(page).at(loc).first()
      let pg-str = if is-front { numbering("i", log-pg) } else { str(log-pg) }

      if it.level == 1 {
        let num-str = if it.element.numbering != none and c-arr.first() > 0 {
          if app != none { numbering("A.", c-arr.first()) } else { str(c-arr.first()) + "." }
        } else { none }
        v(0.55em, weak: true)
        block(breakable: false)[
          #grid(
            columns: (0.42in, 1fr, auto),
            align: (left, left, right),
            if num-str != none { text(weight: "bold")[#num-str] } else { [] },
            [
              #link(loc, text(weight: "bold")[#it.element.body])
              #box(width: 1fr, repeat(text(weight: "regular")[. #h(4pt)]))
            ],
            [#h(4pt)#link(loc, text(weight: "bold")[#pg-str])],
          )
        ]
      } else if it.level == 2 {
        let num-str = if it.element.numbering != none and c-arr.len() >= 2 and c-arr.first() > 0 {
          let fmt = if app != none { "A.1" } else { "1.1" }
          numbering(fmt, ..c-arr.slice(0, 2))
        } else { none }
        block(breakable: false, above: 0.28em)[
          #grid(
            columns: (0.55in, 1fr, auto),
            align: (left, left, right),
            if num-str != none { text(size: 9.2pt)[#h(0.08in)#num-str] } else { [] },
            [
              #set text(size: 9.2pt)
              #link(loc, it.element.body)
              #box(width: 1fr, repeat[. #h(4pt)])
            ],
            [#h(4pt)#link(loc, text(size: 9.2pt)[#pg-str])],
          )
        ]
      }
    }
    outline(title: [Contents], depth: outline-depth, indent: 0em)
  }

  // ==================== MAIN DOCUMENT BODY ====================
  set par(first-line-indent: 1.1em, justify: true, spacing: 0.58em)
  show list: set par(first-line-indent: 0em, spacing: 0.85em)
  show enum: set par(first-line-indent: 0em, spacing: 0.85em)

  doc
}

#show: kdp-book.with(
$if(title)$
  title: [$title$],
$endif$
$if(subtitle)$
  subtitle: [$subtitle$],
$endif$
$if(by-author)$
  author: "$for(by-author)$$it.name.literal$$sep$, $endfor$",
$endif$
$if(lang)$
  lang: "$lang$",
$endif$
$if(toc-depth)$
  outline-depth: $toc-depth$,
$endif$
$if(quarto.language.crossref-ch-prefix)$
  supplement-chapter: "$quarto.language.crossref-ch-prefix$",
$endif$
)
