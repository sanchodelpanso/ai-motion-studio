"""Precision drafting proportions; all dimensions in metres.
Hero assemblies: 1-2m longest side. Detail bevel is 2mm.
Type is flat: outlined DIN Condensed headings; Menlo technical labels.
Blueprint pen widths are calibrated for a 4m-wide sheet at 1920px.
"""
style(form={
    'bevel': .002, 'segments': 2,
    'extrude': 0., 'title_extrude': 0., 'text_bevel': 0.,
    'text_resolution': 3,
    'font': '/System/Library/Fonts/Supplemental/DIN Condensed Bold.ttf',
    'label_font': '/System/Library/Fonts/Menlo.ttc',
    'mono_font': '/System/Library/Fonts/Menlo.ttc'
})
# Video-specific form tokens, used only by parts in lib.py.
BP_FORM = {
    'sheet_width':4.0, 'sheet_height':2.25,
    'pen':.00105, 'fine_pen':.00055, 'contour_pen':.0021,
    'title_size':.16, 'label_size':.045, 'small_size':.032,
    'arrowhead':.027, 'step_radius':.038,
    'hatch_spacing':.018, 'sheet_thickness':.006,
    'dash':.028, 'dash_gap':.019,
}
BP_ISO_ROTATION=(math.radians(54.7356),0.,math.radians(45.))
BP_ORTHO_SCALES={'wide':4.4,'sheet':4.0,'detail':3.6}
# Every future shot calls make_cam(sh.label,...), then sets ORTHO and disables
# DOF. Use this same orientation. Multiview models are rotated within panels,
# not rendered with perspective. Do not bind cameras during foundation setup.
