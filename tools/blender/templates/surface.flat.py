"""Decided: {{MEDIUM}}
TEMPLATE, from the flat recipe and the look's spec. Check it against the look's fills and line, change what
differs, then replace this paragraph with what was decided: shot sessions keep it.
"""
PAPER = "{{PAPER}}"
INKS = {
{{INKS}}
}
INK = INKS["{{INK}}"]

stylised_render()
paper_world(PAPER)
# No sun: nothing is lit. Faces that would merge get different fills (a top, a side) or outlines.
ink_lines(INK, width=1.2)

meaning("paper", flat_material("Look | paper", PAPER))
meaning("card", flat_material("Look | card", PAPER))
meaning("ink", flat_material("Look | ink", INK))
{{MEANINGS}}
