// The poster sky: flat navy, lighter at the horizon, scattered cream stars and
// Earth hanging over the plain, its oceans teal and land cream, with the night
// side printed as navy halftone dots.

shader_type sky;

#include "res://toon.gdshaderinc"

uniform vec4 navy : source_color;
uniform vec4 navy_light : source_color;
uniform vec4 navy_deep : source_color;
uniform vec4 cream : source_color;
uniform vec4 cream_light : source_color;
uniform vec4 teal : source_color;
uniform vec4 teal_light : source_color;
uniform vec3 earth_dir = vec3(0.0, 0.2, -1.0);
uniform float earth_radius = 0.07; // radians
uniform vec3 to_sun = vec3(-0.6, 0.5, -0.6);
uniform vec2 resolution = vec2(1920.0, 1080.0);
uniform float period = 8.0;

float hash3(vec3 p) {
	return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
}

/** Land on Earth: a few caps on the sphere, in Earth's own frame. */
float land(vec3 n) {
	vec3 caps[6] = vec3[](vec3(0.3, 0.6, 0.74), vec3(-0.5, 0.3, 0.8), vec3(0.6, -0.4, 0.7), vec3(-0.2, -0.7, 0.68), vec3(0.85, 0.2, 0.48), vec3(-0.8, -0.1, 0.55));
	float sizes[6] = float[](0.93, 0.95, 0.94, 0.96, 0.97, 0.965);
	float l = 0.0;
	for (int i = 0; i < 6; i++) {
		l = max(l, step(sizes[i], dot(n, normalize(caps[i]))));
	}
	return l;
}

void sky() {
	vec3 d = normalize(EYEDIR);
	vec2 px = SCREEN_UV * resolution;
	vec3 col = mix(navy_light.rgb, navy.rgb, smoothstep(0.0, 0.22, d.y));
	// Stars: one candidate per cell of a direction grid.
	vec3 cell = floor(d * 160.0);
	float h = hash3(cell);
	if (h < 0.035 && d.y > 0.02) {
		vec3 centre = normalize((cell + vec3(hash3(cell + 1.0), hash3(cell + 2.0), hash3(cell + 3.0))) / 160.0);
		float size = 0.0012 + 0.0012 * hash3(cell + 4.0);
		if (acos(clamp(dot(d, centre), -1.0, 1.0)) < size) {
			col = mix(cream.rgb, cream_light.rgb, step(0.5, h / 0.035));
		}
	}
	// Earth.
	vec3 e = normalize(earth_dir);
	float a = acos(clamp(dot(d, e), -1.0, 1.0));
	if (a < earth_radius * 1.14 && a >= earth_radius) {
		col = mix(col, teal_light.rgb, 0.3);
	}
	if (a < earth_radius) {
		vec3 t1 = normalize(cross(vec3(0.0, 1.0, 0.0), e));
		vec3 t2 = cross(e, t1);
		float u = dot(d - e, t1) / sin(earth_radius);
		float v = dot(d - e, t2) / sin(earth_radius);
		float w = sqrt(max(0.0, 1.0 - u * u - v * v));
		vec3 n = normalize(-e * w + t1 * u + t2 * v);
		// Earth's own frame, for the continents.
		vec3 ne = vec3(dot(n, t1), dot(n, t2), dot(n, -e));
		vec3 c = mix(teal.rgb, cream.rgb, land(ne));
		float cloud = step(0.985, abs(sin(ne.y * 9.0 + ne.x * 3.0))) * step(0.0, ne.x + 0.3);
		c = mix(c, cream_light.rgb, cloud);
		float day = dot(n, normalize(to_sun));
		float night = 1.0 - smoothstep(-0.15, 0.2, day);
		c = mix(c, navy_deep.rgb, halftone(px, night * 0.85, period));
		col = c;
	}
	COLOR = col;
}
