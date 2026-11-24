// Poster shading for the lunar ground. The vertex colour marks tones, as the
// 2D art drew them: red for the big darker patches (a halftone tint here),
// green for crater floors, blue for the ore crater's floor with amber dots.

shader_type spatial;
render_mode ambient_light_disabled, specular_disabled;

#include "res://toon.gdshaderinc"

uniform vec4 cream : source_color;
uniform vec4 cream_dark : source_color;
uniform vec4 dust : source_color;
uniform vec4 amber : source_color;
uniform vec4 shadow : source_color;
uniform bool tones = true; // off for meshes without tone colours
uniform float lo = 0.12;
uniform float hi = 0.4;
uniform float period = 8.0;

varying vec3 v_lit;
varying vec3 v_shade;

void fragment() {
	vec2 px = FRAGCOORD.xy;
	vec3 c = cream.rgb;
	vec3 t = tones ? COLOR.rgb : vec3(0.0);
	float patch = smoothstep(0.35, 0.65, t.r);
	float floor_ = smoothstep(0.35, 0.65, t.g);
	float ore = smoothstep(0.35, 0.65, t.b);
	c = mix(c, cream_dark.rgb, halftone(px + vec2(3.0), 0.3 * patch, period));
	c = mix(c, cream_dark.rgb, floor_);
	c = mix(c, cream_dark.rgb, ore);
	c = mix(c, amber.rgb, halftone(px, 0.45 * ore, period));
	v_lit = c;
	v_shade = dust.rgb;
	ALBEDO = vec3(1.0);
	ROUGHNESS = 1.0;
}

void light() {
	float l = clamp(dot(NORMAL, LIGHT), 0.0, 1.0) * ATTENUATION;
	DIFFUSE_LIGHT += mix(v_lit, v_shade, shade_amount(l, FRAGCOORD.xy, lo, hi, period));
}
