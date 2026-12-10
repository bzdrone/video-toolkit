// Tyre tracks: every mark is laid at a frame (UV.x) by a clip (UV.y), and shows
// from then on, in its own clip only. Colour and opacity come from the vertex.

shader_type spatial;
render_mode depth_draw_never, shadows_disabled, cull_disabled;

uniform float now = 0.0;
uniform float clip = 0.0;

void fragment() {
	if (UV.x > now || abs(UV.y - clip) > 0.5) {
		discard;
	}
	ALBEDO = COLOR.rgb;
	ROUGHNESS = 0.9;
	ALPHA = COLOR.a;
}
