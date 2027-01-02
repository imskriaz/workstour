// Open water: rivers, canals, ponds and ditches. Small waves run over its
// top face in the scene's own metres, so neighbouring pieces meet without a
// seam, and it pales towards the sky at a low angle as real water does.
// Far off the waves are smoothed away, which keeps the surface from
// shimmering. Wave lengths and strengths are design values.
const still = () =>
  globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const clock = {
  // Read by the renderer whenever it draws water.
  get value() {
    return still() ? 0 : (performance.now() / 1000) % 3600;
  },
};
export function openWater(material) {
  material.roughness = 0.2;
  material.metalness = 0;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.waterTime = clock;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWaterAt;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 waterAt = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          waterAt = instanceMatrix * waterAt;
        #endif
        vWaterAt = ( modelMatrix * waterAt ).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vWaterAt;
        uniform float waterTime;
        vec2 wave( vec2 at, vec2 way, float size, float speed ) {
          return way * cos( dot( at, way ) * 6.2832 / size + waterTime * speed );
        }`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          float far = length( vViewPosition );
          float near1 = 1.0 - smoothstep( 14.0, 60.0, far );
          float near2 = 1.0 - smoothstep( 50.0, 240.0, far );
          vec2 at = vWaterAt.xz + 0.35 * sin( vWaterAt.zx * 0.9 );
          vec2 slope = near2 * ( wave( at, vec2( 0.86, 0.51 ), 5.3, 0.9 ) + wave( at, vec2( -0.42, 0.91 ), 3.7, 1.2 ) ) * 0.045
            + near1 * ( wave( at, vec2( 0.28, -0.96 ), 1.31, 2.1 ) + wave( at, vec2( -0.93, -0.36 ), 0.83, 2.7 ) + wave( at, vec2( 0.7, 0.71 ), 0.47, 3.6 ) ) * 0.05;
          vec3 up = normalize( vec3( -slope.x, 1.0, -slope.y ) );
          normal = normalize( ( viewMatrix * vec4( up, 0.0 ) ).xyz );
          float glance = pow( 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 ), 3.0 );
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.25, 0.34, 0.41 ), glance * 0.62 );
        }`,
      );
  };
  material.customProgramCacheKey = () => "open-water";
  return material;
}
