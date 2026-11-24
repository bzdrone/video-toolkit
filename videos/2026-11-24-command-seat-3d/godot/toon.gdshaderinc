// Shared by the poster shaders: halftone dots in screen space and the toon
// light bands. The 2D video shades with flat colours and halftone dots at 30
// degrees; here every surface does the same from the sun.

const float DOT_ANGLE = 0.5236; // 30 degrees, as the 2D art's patterns

/** 1 inside a halftone dot that covers `coverage` (0..1) of its cell, else 0, antialiased. */
float halftone(vec2 px, float coverage, float period) {
	if (coverage <= 0.001) return 0.0;
	if (coverage >= 0.999) return 1.0;
	float c = cos(DOT_ANGLE), s = sin(DOT_ANGLE);
	vec2 p = mat2(vec2(c, s), vec2(-s, c)) * px / period;
	float d = length(fract(p) - 0.5);
	// Dots grow until they touch, then the gaps between them shrink.
	float r = coverage < 0.785 ? sqrt(coverage / 3.14159) : 0.5 + (coverage - 0.785) * 1.1;
	float aa = 0.75 / period;
	return 1.0 - smoothstep(r - aa, r + aa, d);
}

/** How much of the shade colour shows for a light level (lambert times shadow): 0 lit, 1 in shade, dots between. */
float shade_amount(float light, vec2 px, float lo, float hi, float period) {
	if (light >= hi) return 0.0;
	if (light <= lo) return 1.0;
	return halftone(px, 1.0 - (light - lo) / (hi - lo), period);
}
