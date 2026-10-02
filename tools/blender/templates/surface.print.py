"""Decided: {{MEDIUM}}
TEMPLATE, from the print recipe and the look's spec. Check it against the look's shading, shadows and line,
change what differs, then replace this paragraph with what was decided: shot sessions keep it.
"""
PAPER = "{{PAPER}}"
INKS = {
{{INKS}}
}
INK = INKS["{{INK}}"]

stylised_render()
paper_world(PAPER)
look_sun(angle=15, shadows=True)
ink_lines(INK, width=1.2)

# One treatment per meaning, the same in every shot: an ink at a density, bare paper, or a flat line colour.
meaning("paper", ink_material("Look | paper", INK, fill=0.0, shade=0.55, paper=PAPER))   # the ground: shadows print as stipple
meaning("card", ink_material("Look | card", INK, fill=0.0, shade=0.45, paper=PAPER))     # unprinted objects
meaning("ink", flat_material("Look | ink", INK))                                       # type, wires, line work
{{MEANINGS}}
