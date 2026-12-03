// Fireball puffs: a hot core fading to a cooler, transparent rim, so a sphere
// reads as a round billow rather than a flat disc. Set per puff with
// set_instance_shader_parameter().

shader_type spatial;
render_mode unshaded, depth_draw_never, shadows_disabled, fog_disabled;

instance uniform vec4 core : source_color = vec4(1.0, 0.9, 0.6, 1.0);
instance uniform vec4 rim : source_color = vec4(1.0, 0.4, 0.1, 1.0);
instance uniform float alpha = 1.0;
instance uniform float energy = 3.0;

void fragment() {
	float f = clamp(dot(NORMAL, VIEW), 0.0, 1.0);
	ALBEDO = mix(rim.rgb, core.rgb, pow(f, 1.4)) * energy;
	ALPHA = alpha * smoothstep(0.0, 0.45, f);
}
