// Strip the trailing period from orange-book level-1 chapter/appendix numbers in inline cross-references
#show ref: it => {
  let el = it.element
  if el != none and el.func() == heading and el.level == 1 and el.numbering != none {
    let num = numbering(el.numbering, ..counter(heading).at(el.location())).trim(".", at: end)
    link(el.location())[#el.supplement #num]
  } else {
    it
  }
}
