// Smoke and dust puffs: lit by the sun, with a soft transparent edge and a
// soft fade where they meet the ground. Set per puff with
// set_instance_shader_parameter().

shader_type spatial;
render_mode depth_draw_never, shadows_disabled;

uniform sampler2D depth_tex : hint_depth_texture, filter_nearest;
instance uniform vec4 color : source_color = vec4(0.25, 0.24, 0.23, 1.0);
instance uniform float alpha = 0.5;

void fragment() {
	float f = clamp(dot(NORMAL, VIEW), 0.0, 1.0);
	float depth = texture(depth_tex, SCREEN_UV).r;
	vec4 behind = INV_PROJECTION_MATRIX * vec4(SCREEN_UV * 2.0 - 1.0, depth, 1.0);
	behind.xyz /= behind.w;
	float soft = clamp((VERTEX.z - behind.z) / 1.5, 0.0, 1.0);
	ALBEDO = color.rgb;
	ROUGHNESS = 1.0;
	ALPHA = alpha * smoothstep(0.0, 0.6, f) * soft;
}
