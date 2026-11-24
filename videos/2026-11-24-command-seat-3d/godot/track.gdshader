// Tread tracks: ribbons laid along each vehicle's whole path, with the frame
// each point was driven over in UV.x. Only the stretch from `now - 420` to
// `now` shows, as in the 2D video, printed as halftone dots.

shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled, shadows_disabled;

#include "res://toon.gdshaderinc"

uniform vec4 color : source_color;
uniform float now = 0.0;
uniform float period = 8.0;

void fragment() {
	float age = now - UV.x;
	if (age < 0.0 || age > 420.0) discard;
	if (halftone(FRAGCOORD.xy, 0.5 * (1.0 - age / 420.0), period * 0.75) < 0.5) discard;
	ALBEDO = color.rgb;
}
