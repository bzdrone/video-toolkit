// Full-screen pass: dims and desaturates everything outside the square play
// area, so the board reads as clearly as the 2D video's while the town around
// it stays visible. Each pixel's world position is rebuilt from the depth buffer,
// so a building is dimmed by where it stands, not by where it appears on screen.
// It draws before the other transparent effects (render_priority -128), so
// explosions and pop-ups are never dimmed.

shader_type spatial;
render_mode unshaded, fog_disabled, depth_draw_never, depth_test_disabled, cull_disabled, shadows_disabled;

uniform sampler2D screen_tex : hint_screen_texture, filter_linear_mipmap;
uniform sampler2D depth_tex : hint_depth_texture, filter_nearest;
uniform float map_size = 100.0;
uniform float feather = 5.0;
uniform float darken = 0.5;
uniform float desaturate = 0.6;

void vertex() {
	POSITION = vec4(VERTEX.xy, 1.0, 1.0);
}

void fragment() {
	float depth = texture(depth_tex, SCREEN_UV).r;
	vec4 view = INV_PROJECTION_MATRIX * vec4(SCREEN_UV * 2.0 - 1.0, depth, 1.0);
	view.xyz /= view.w;
	vec3 world = (INV_VIEW_MATRIX * vec4(view.xyz, 1.0)).xyz;
	float d = max(max(-world.x, world.x - map_size), max(-world.z, world.z - map_size));
	float outside = smoothstep(0.0, feather, d);
	vec3 col = textureLod(screen_tex, SCREEN_UV, 0.0).rgb;
	float grey = dot(col, vec3(0.299, 0.587, 0.114));
	vec3 dim = mix(col, vec3(grey), desaturate) * (1.0 - darken);
	ALBEDO = mix(col, dim, outside);
}
