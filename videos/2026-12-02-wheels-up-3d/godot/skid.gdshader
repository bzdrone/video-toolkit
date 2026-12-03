// Skid marks: every mark is laid at a frame (UV.x) and appears from then on.

shader_type spatial;
render_mode depth_draw_never, shadows_disabled, cull_disabled;

uniform float now = 0.0;

void fragment() {
	if (UV.x > now) {
		discard;
	}
	ALBEDO = vec3(0.07, 0.07, 0.08);
	ROUGHNESS = 1.0;
	ALPHA = 0.55;
}
