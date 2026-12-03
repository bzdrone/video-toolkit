// Cloud puffs: white, lit softly from above and the sun's side, with a soft
// edge so overlapping spheres read as one billow. Fades out when the camera
// is close, so flying through a cloud whitens the view gently instead of
// filling it.

shader_type spatial;
render_mode depth_draw_never, shadows_disabled, cull_back;

instance uniform float alpha = 0.9;

void fragment() {
	float f = clamp(dot(NORMAL, VIEW), 0.0, 1.0);
	float dist = length(VERTEX);
	float near = smoothstep(20.0, 90.0, dist);
	vec3 n = (INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz;
	float up = n.y * 0.5 + 0.5;
	ALBEDO = mix(vec3(0.78, 0.82, 0.88), vec3(1.0), up);
	ROUGHNESS = 1.0;
	SPECULAR = 0.0;
	ALPHA = alpha * smoothstep(0.0, 0.5, f) * near;
}
