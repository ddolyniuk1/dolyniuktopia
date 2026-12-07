import * as THREE from 'three';

/**
 * Animal Crossing-style Rolling Horizon / Curved World shader system!
 * Curves world vertices smoothly downward over a cozy rolling cylinder/planet horizon
 * centered on the player while in the 3D Hub, and disables cleanly inside minigames.
 */

export const CURVE_COEFF_Z = 0.0078;
export const CURVE_COEFF_X = 0.0034;
export const CURVE_MAX_DROP = 44.0;

export const WORLD_CURVE_UNIFORMS = {
  uCurveFocus: { value: new THREE.Vector3(0, 0, 0) },
  uCurveStrength: { value: 1.0 }
};

/** Exact CPU mirror of the vertex shader curve drop so curved raycasting is pixel-accurate. */
export function computeWorldCurveDrop(wx, wz) {
  const s = WORLD_CURVE_UNIFORMS.uCurveStrength.value;
  if (s <= 0.0001) return 0;
  const fx = WORLD_CURVE_UNIFORMS.uCurveFocus.value.x;
  const fz = WORLD_CURVE_UNIFORMS.uCurveFocus.value.z;
  const dx = wx - fx;
  const dz = wz - fz;
  return Math.min((dz * dz * CURVE_COEFF_Z + dx * dx * CURVE_COEFF_X) * s, CURVE_MAX_DROP);
}

/** GLSL snippet shared by custom ShaderMaterials (Ocean Water & Snow Globe Glass Domes). */
export const WORLD_CURVE_GLSL_DECL = `
uniform vec3 uCurveFocus;
uniform float uCurveStrength;
float calcWorldCurveDrop(vec3 wp) {
  float dx = wp.x - uCurveFocus.x;
  float dz = wp.z - uCurveFocus.z;
  return min((dz * dz * ${CURVE_COEFF_Z.toFixed(5)} + dx * dx * ${CURVE_COEFF_X.toFixed(5)}) * uCurveStrength, ${CURVE_MAX_DROP.toFixed(1)});
}
`;

/** Patches a built-in Three.js material (MeshStandardMaterial, MeshBasicMaterial, PointsMaterial) to curve with the world. */
export function applyWorldCurveToMaterial(mat) {
  if (!mat || mat.isShaderMaterial || mat.userData.__worldCurvePatched) return;
  mat.userData.__worldCurvePatched = true;

  const prevCompile = mat.onBeforeCompile;
  const prevCacheKey = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : null;

  mat.customProgramCacheKey = () => {
    const base = prevCacheKey ? prevCacheKey() : '';
    return `${base}|worldCurveV1`;
  };

  mat.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile(shader, renderer);
    shader.uniforms.uCurveFocus = WORLD_CURVE_UNIFORMS.uCurveFocus;
    shader.uniforms.uCurveStrength = WORLD_CURVE_UNIFORMS.uCurveStrength;

    shader.vertexShader =
      `uniform vec3 uCurveFocus;\nuniform float uCurveStrength;\n` +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
        vec4 mvPosition = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
        #endif
        vec4 wcWorldPos = modelMatrix * mvPosition;
        float wcDx = wcWorldPos.x - uCurveFocus.x;
        float wcDz = wcWorldPos.z - uCurveFocus.z;
        float wcDrop = min((wcDz * wcDz * ${CURVE_COEFF_Z.toFixed(5)} + wcDx * wcDx * ${CURVE_COEFF_X.toFixed(5)}) * uCurveStrength, ${CURVE_MAX_DROP.toFixed(1)});
        wcWorldPos.y -= wcDrop;
        mvPosition = viewMatrix * wcWorldPos;
        gl_Position = projectionMatrix * mvPosition;
        `
      );
  };
  mat.needsUpdate = true;
}

/** Recursively patches every mesh & point material in a 3D hierarchy (e.g. HubWorld.group). */
export function applyWorldCurveToObject(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (!obj.material) return;
    if (obj.isMesh || obj.isPoints || obj.isLine) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        applyWorldCurveToMaterial(mat);
      }
    }
  });
}
