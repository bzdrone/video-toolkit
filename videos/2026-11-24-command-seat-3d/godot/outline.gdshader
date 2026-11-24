// Full-screen pass: bold ink outlines like the 2D art's, wherever depth jumps
// (silhouettes) or the surface turns sharply (hard edges). Drawn before the
// other transparent effects (render_priority -128).
//
// Depth edges use the Laplacian of 1/z, which is zero across any flat
// surface however steeply it's seen, so the ground doesn't fill with lines.

shader_type spatial;
render_mode unshaded, fog_disabled, depth_draw_never, depth_test_disabled, cull_disabled, shadows_disabled;

uniform sampler2D screen_tex : hint_screen_texture, filter_nearest;
uniform sampler2D depth_tex : hint_depth_texture, filter_nearest;
uniform sampler2D normal_tex : hint_normal_roughness_texture, filter_nearest;
uniform vec4 ink : source_color;
uniform float width = 1.6; // pixels from the centre to each sample
uniform float depth_threshold = 0.06;
uniform float normal_threshold = 0.25;
uniform float fade_from = 150.0; // metres: outlines thin out beyond this, so far-off detail doesn't turn to specks
uniform float fade_to = 450.0;

void vertex() {
	POSITION = vec4(VERTEX.xy, 1.0, 1.0);
}

float inv_z(vec2 uv, mat4 inv_proj) {
	float d = texture(depth_tex, uv).r;
	vec4 v = inv_proj * vec4(uv * 2.0 - 1.0, d, 1.0);
	return 1.0 / max(1e-4, -v.z / v.w);
}

vec3 normal_at(vec2 uv) {
	return normalize(texture(normal_tex, uv).xyz * 2.0 - 1.0);
}

void fragment() {
	vec2 px = width / VIEWPORT_SIZE;
	vec2 uv = SCREEN_UV;
	vec3 col = texture(screen_tex, uv).rgb;
	float c = inv_z(uv, INV_PROJECTION_MATRIX);
	float edge = 0.0;
	// Sky (nothing drawn) has 1/z of almost 0; only outline the geometry side.
	if (c > 2e-4) {
		vec2 o[4] = vec2[](vec2(px.x, 0.0), vec2(-px.x, 0.0), vec2(0.0, px.y), vec2(0.0, -px.y));
		float sum = 0.0;
		float n_edge = 0.0;
		vec3 nc = normal_at(uv);
		for (int i = 0; i < 4; i++) {
			float zi = inv_z(uv + o[i], INV_PROJECTION_MATRIX);
			sum += zi;
			vec3 ni = normal_at(uv + o[i]);
			n_edge = max(n_edge, 1.0 - dot(nc, ni));
		}
		float lap = abs(sum - 4.0 * c) / c;
		edge = max(smoothstep(depth_threshold, depth_threshold * 1.6, lap), smoothstep(normal_threshold, normal_threshold * 1.4, n_edge));
		edge *= mix(1.0, 0.35, smoothstep(fade_from, fade_to, 1.0 / c));
	}
	ALBEDO = mix(col, ink.rgb, edge);
}
