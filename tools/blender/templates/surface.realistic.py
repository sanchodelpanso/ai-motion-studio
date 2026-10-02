"""Decided: {{MEDIUM}}
TEMPLATE, from the realistic recipe and the look's spec. Check it against the look's materials and light,
change what differs, then replace this paragraph with what was decided: shot sessions keep it.
"""
PAPER = "{{PAPER}}"
INKS = {
{{INKS}}
}

# The background, and a key, fill and rim. Bloom, glare or motion blur, when the look has them, go here too.
paper_world(PAPER, sky="#3A3D44")
studio_lights()
scene.render.use_freestyle = False

# Principled materials by meaning, the same in every shot. Give the hero materials their own roughness.
meaning("paper", hex=PAPER, like="card")
meaning("card", hex="#F2F0EC")
meaning("ink", hex=INKS["{{INK}}"])
{{MEANINGS}}
