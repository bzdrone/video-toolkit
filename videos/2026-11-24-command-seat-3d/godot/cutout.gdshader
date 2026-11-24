// Flat poster shapes for effects: explosions, smoke, dust, flashes. Unshaded
// and opaque, so the outline pass inks their edges. `billboard` turns them to
// face the camera, `spin` turns them in the picture plane, and halftone dots
// in `dots` can either print over the shape or, with `dots_only`, be all of it
// (scorch marks, glows on the ground).

shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled, shadows_disabled;

#include "res://toon.gdshaderinc"

uniform bool billboard = true;
uniform bool dots_only = false;
uniform float period = 8.0;
instance uniform vec4 color : source_color = vec4(1.0);
instance uniform vec4 dots : source_color = vec4(0.0);
instance uniform float coverage = 0.0;
instance uniform float spin = 0.0;

void vertex() {
	float c = cos(spin);
	float s = sin(spin);
	VERTEX.xy = mat2(vec2(c, s), vec2(-s, c)) * VERTEX.xy;
	if (billboard) {
		vec3 scale = vec3(length(MODEL_MATRIX[0].xyz), length(MODEL_MATRIX[1].xyz), length(MODEL_MATRIX[2].xyz));
		MODELVIEW_MATRIX = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0] * scale.x, INV_VIEW_MATRIX[1] * scale.y, INV_VIEW_MATRIX[2] * scale.z, MODEL_MATRIX[3]);
		MODELVIEW_NORMAL_MATRIX = mat3(MODELVIEW_MATRIX);
	}
}

void fragment() {
	float d = halftone(FRAGCOORD.xy, coverage, period);
	if (dots_only) {
		if (d < 0.5) {
			discard;
		}
		ALBEDO = dots.rgb;
	} else {
		ALBEDO = mix(color.rgb, dots.rgb, d);
	}
}
