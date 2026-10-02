"""Decided: {{MEDIUM}}
TEMPLATE, from the toon recipe and the look's spec. Check it against the look's shading, shadows and line,
change what differs, then replace this paragraph with what was decided: shot sessions keep it.
"""
PAPER = "{{PAPER}}"
INKS = {
{{INKS}}
}
INK = INKS["{{INK}}"]

stylised_render()
paper_world(PAPER)
look_sun(angle=12, shadows=True)
ink_lines(INK, width=2.0)

# Each meaning in two bands (lit, and a darker cooler shade picked by hand, never black), the same in every shot.
meaning("paper", toon_material("Look | ground", PAPER))   # the ground: cast shadows are flat shapes
meaning("card", toon_material("Look | card", PAPER))
meaning("ink", flat_material("Look | ink", INK))         # type, wires, line work
{{MEANINGS}}
