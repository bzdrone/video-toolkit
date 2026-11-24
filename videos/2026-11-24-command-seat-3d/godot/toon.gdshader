// Poster shading for the hardware: the palette colour where the sun falls, its
// darker partner in shade and cast shadow, and halftone dots between. Ambient
// light and highlights are off and the tonemapper is linear, so the colours
// come out exactly as the 2D palette.
//
// Per instance: `flash` whitens (a hit, the build), `charred` turns a vehicle
// into a burnt-out wreck.

shader_type spatial;
render_mode ambient_light_disabled, specular_disabled;

#include "res://toon.gdshaderinc"

uniform vec4 lit : source_color = vec4(1.0);
uniform vec4 shade : source_color = vec4(0.5);
uniform vec4 burnt : source_color = vec4(0.08, 0.1, 0.19, 1.0);
uniform vec4 burnt_shade : source_color = vec4(0.03, 0.035, 0.07, 1.0);
uniform float lo = 0.1;
uniform float hi = 0.38;
uniform float period = 8.0;
instance uniform float flash = 0.0;
instance uniform float charred = 0.0;

varying vec3 v_lit;
varying vec3 v_shade;

void fragment() {
	vec3 white = vec3(1.0);
	v_lit = mix(mix(lit.rgb, burnt.rgb, charred), white, flash);
	v_shade = mix(mix(shade.rgb, burnt_shade.rgb, charred), white, flash * 0.85);
	ALBEDO = vec3(1.0);
	ROUGHNESS = 1.0;
}

void light() {
	float l = clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * ATTENUATION;
	DIFFUSE_LIGHT += mix(v_lit, v_shade, shade_amount(l, FRAGCOORD.xy, lo, hi, period));
}
