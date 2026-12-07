import * as THREE from 'three';
import { computeWorldCurveDrop, WORLD_CURVE_UNIFORMS } from './WorldCurve.js';

/**
 * Lightweight, zero-allocation Software Occlusion + Frustum + Curved-Horizon Culler.
 * Uses linear view-space depth (`clip.w === -viewZ`) for rock-solid precision across the
 * entire 260-unit archipelago:
 *  1. 6-plane Curved-Space Camera Frustum Culling
 *  2. Gap-free 1D Rolling-Horizon Ocean Crest Occlusion (culls distant islands/bridges/props
 *     dropped beneath the Animal Crossing curved ocean horizon)
 *  3. 64x32 Linear-Depth Software Occlusion Buffer (front-to-back opaque island/hill occluders)
 */
export class OcclusionCuller {
  constructor({ width = 64, height = 32 } = {}) {
    this.width = width;
    this.height = height;
    this.depthBuf = new Float32Array(width * height);
    this.horizonY = new Float32Array(width);
    this.horizonZ = new Float32Array(width);

    this._projScreen = new THREE.Matrix4();
    this._frustum = new THREE.Frustum();
    this._sphere = new THREE.Sphere();
    this._v4 = new THREE.Vector4();
    this._camPos = new THREE.Vector3();

    this.stats = {
      tested: 0,
      frustumCulled: 0,
      horizonCulled: 0,
      occlusionCulled: 0,
      visible: 0
    };
  }

  beginFrame(camera) {
    camera.updateMatrixWorld();
    this._projScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this._frustum.setFromProjectionMatrix(this._projScreen);
    camera.getWorldPosition(this._camPos);

    this.depthBuf.fill(1e6);
    this.horizonY.fill(-2.0);
    this.horizonZ.fill(1e6);

    this.stats.tested = 0;
    this.stats.frustumCulled = 0;
    this.stats.horizonCulled = 0;
    this.stats.occlusionCulled = 0;
    this.stats.visible = 0;

    // Sample the curved ocean horizon crest when Animal Crossing world curve is active
    if (WORLD_CURVE_UNIFORMS.uCurveStrength.value > 0.01) {
      this._buildCurvedOceanHorizon();
    }
  }

  _projectClip(wx, wy, wz) {
    this._v4.set(wx, wy, wz, 1.0).applyMatrix4(this._projScreen);
    return this._v4;
  }

  _buildCurvedOceanHorizon() {
    const fx = WORLD_CURVE_UNIFORMS.uCurveFocus.value.x;
    const fz = WORLD_CURVE_UNIFORMS.uCurveFocus.value.z;
    const seaY = -0.62;
    const W = this.width;
    const H = this.height;

    // Dense distances around the true rolling-horizon ocean crest (~25u ahead of focus)
    const dists = [12, 16, 20, 23, 25.5, 28, 32, 38, 46, 56];
    const steps = 40;

    for (let di = 0; di < dists.length; di++) {
      const d = dists[di];
      const lateralMax = (d + 16) * 1.35;
      let prevValid = false;
      let prevColF = 0;
      let prevNdcY = -2;
      let prevLinZ = 1e6;

      for (let s = 0; s <= steps; s++) {
        const u = (s / steps) * 2 - 1;
        const wx = fx + u * lateralMax;
        const wz = fz - d;
        const wy = seaY - computeWorldCurveDrop(wx, wz);

        const p = this._projectClip(wx, wy, wz);
        if (p.w <= 0.2) {
          prevValid = false;
          continue;
        }
        const invW = 1.0 / p.w;
        const ndcX = p.x * invW;
        const ndcY = p.y * invW;
        const linZ = p.w;
        const colF = (ndcX * 0.5 + 0.5) * W;

        if (prevValid) {
          // Linearly interpolate across EVERY column between prevColF and colF -> zero gaps!
          let cStart = Math.floor(Math.min(prevColF, colF));
          let cEnd = Math.ceil(Math.max(prevColF, colF));
          const span = colF - prevColF;
          if (cEnd >= 0 && cStart < W) {
            cStart = Math.max(0, cStart);
            cEnd = Math.min(W - 1, cEnd);
            for (let col = cStart; col <= cEnd; col++) {
              const t = Math.abs(span) > 1e-4 ? Math.max(0, Math.min(1, (col + 0.5 - prevColF) / span)) : 0.5;
              const yInterp = prevNdcY + (ndcY - prevNdcY) * t;
              const zInterp = prevLinZ + (linZ - prevLinZ) * t;
              if (yInterp > this.horizonY[col]) {
                this.horizonY[col] = yInterp;
                this.horizonZ[col] = zInterp;
              }
              // Fill opaque ocean cells strictly below the ocean surface in the linear depth buffer
              const rowTop = Math.floor((1 - (yInterp * 0.5 + 0.5)) * H) + 1;
              const r0 = Math.max(0, rowTop);
              for (let r = r0; r < H; r++) {
                const idx = r * W + col;
                if (zInterp < this.depthBuf[idx]) this.depthBuf[idx] = zInterp;
              }
            }
          }
        }

        prevValid = true;
        prevColF = colF;
        prevNdcY = ndcY;
        prevLinZ = linZ;
      }
    }
  }

  /**
   * Conservatively rasterizes an opaque occluder (e.g. solid island rock body) into the
   * 64x32 linear-depth buffer. Shrunk (`shrink = 0.74`) so it never over-occludes silhouettes.
   */
  rasterizeOccluder(cx, cy, cz, rx, ry, rz) {
    const sx = rx * 0.74;
    const sy = ry * 0.74;
    const sz = rz * 0.74;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    let maxLinZ = 0;

    for (let ix = -1; ix <= 1; ix += 2) {
      for (let iy = -1; iy <= 1; iy += 2) {
        for (let iz = -1; iz <= 1; iz += 2) {
          const vx = cx + ix * sx;
          const vz = cz + iz * sz;
          const vy = cy + iy * sy - computeWorldCurveDrop(vx, vz);
          const p = this._projectClip(vx, vy, vz);
          if (p.w <= 0.5) return; // Near-plane clip -> skip conservative write
          const invW = 1.0 / p.w;
          const nx = p.x * invW;
          const ny = p.y * invW;
          if (nx < minX) minX = nx;
          if (nx > maxX) maxX = nx;
          if (ny < minY) minY = ny;
          if (ny > maxY) maxY = ny;
          if (p.w > maxLinZ) maxLinZ = p.w; // Conservative: write farthest corner depth
        }
      }
    }

    if (maxX < -1 || minX > 1 || maxY < -1 || minY > 1) return;
    const W = this.width;
    const H = this.height;
    const c0 = Math.max(0, Math.ceil((minX * 0.5 + 0.5) * W));
    const c1 = Math.min(W - 1, Math.floor((maxX * 0.5 + 0.5) * W));
    const r0 = Math.max(0, Math.ceil((1 - (maxY * 0.5 + 0.5)) * H));
    const r1 = Math.min(H - 1, Math.floor((1 - (minY * 0.5 + 0.5)) * H));

    for (let r = r0; r <= r1; r++) {
      const rowOff = r * W;
      for (let c = c0; c <= c1; c++) {
        if (maxLinZ < this.depthBuf[rowOff + c]) {
          this.depthBuf[rowOff + c] = maxLinZ;
        }
      }
    }
  }

  /**
   * Tests a curved-space bounding box against:
   *  1. Camera frustum (fast curved-sphere reject + tight 8-corner NDC box reject)
   *  2. Gap-free Curved Ocean Horizon Crest (culls objects submerged beneath the curved ocean)
   *  3. 64x32 Linear-Depth Software Occlusion Buffer
   */
  isBoxVisible(cx, cy, cz, rx, ry, rz) {
    this.stats.tested += 1;

    const drop = computeWorldCurveDrop(cx, cz);
    const wy = cy - drop;
    const boundR = Math.hypot(rx, ry, rz) + 1.4;

    // 1. Fast sphere frustum test in curved world space
    this._sphere.center.set(cx, wy, cz);
    this._sphere.radius = boundR;
    if (!this._frustum.intersectsSphere(this._sphere)) {
      this.stats.frustumCulled += 1;
      return false;
    }

    // Never occlusion-cull anything very close to camera
    const camDistSq =
      (cx - this._camPos.x) ** 2 + (wy - this._camPos.y) ** 2 + (cz - this._camPos.z) ** 2;
    if (camDistSq < (boundR + 4) ** 2) {
      this.stats.visible += 1;
      return true;
    }

    // 2. Project 8 padded corners to NDC + linear view depth
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    let minLinZ = Infinity;
    const px = rx + 0.55;
    const py = ry + 0.55;
    const pz = rz + 0.55;

    for (let ix = -1; ix <= 1; ix += 2) {
      for (let iy = -1; iy <= 1; iy += 2) {
        for (let iz = -1; iz <= 1; iz += 2) {
          const vx = cx + ix * px;
          const vz = cz + iz * pz;
          const vy = cy + iy * py - computeWorldCurveDrop(vx, vz);
          const p = this._projectClip(vx, vy, vz);
          // Any corner behind near plane -> conservatively visible
          if (p.w <= 0.35) {
            this.stats.visible += 1;
            return true;
          }
          const invW = 1.0 / p.w;
          const nx = p.x * invW;
          const ny = p.y * invW;
          if (nx < minX) minX = nx;
          if (nx > maxX) maxX = nx;
          if (ny < minY) minY = ny;
          if (ny > maxY) maxY = ny;
          if (p.w < minLinZ) minLinZ = p.w;
        }
      }
    }

    if (maxX < -1.03 || minX > 1.03 || maxY < -1.03 || minY > 1.03) {
      this.stats.frustumCulled += 1;
      return false;
    }

    const W = this.width;
    const H = this.height;
    const c0 = Math.max(0, Math.floor((minX * 0.5 + 0.5) * W));
    const c1 = Math.min(W - 1, Math.ceil((maxX * 0.5 + 0.5) * W));
    const r0 = Math.max(0, Math.floor((1 - (maxY * 0.5 + 0.5)) * H));
    const r1 = Math.min(H - 1, Math.ceil((1 - (minY * 0.5 + 0.5)) * H));

    // 3. Curved Ocean Horizon Occlusion test:
    // If the object's highest screen Y is strictly below the ocean crest AND it lies behind the crest
    if (WORLD_CURVE_UNIFORMS.uCurveStrength.value > 0.01) {
      let allBelowHorizon = true;
      for (let c = c0; c <= c1; c++) {
        if (maxY >= this.horizonY[c] - 0.015 || minLinZ <= this.horizonZ[c] + 1.0) {
          allBelowHorizon = false;
          break;
        }
      }
      if (allBelowHorizon) {
        this.stats.horizonCulled += 1;
        return false;
      }
    }

    // 4. Software 64x32 Linear-Depth Occlusion Buffer test: visible if ANY covered cell is closer
    const depthMargin = 0.75;
    for (let r = r0; r <= r1; r++) {
      const rowOff = r * W;
      for (let c = c0; c <= c1; c++) {
        if (minLinZ <= this.depthBuf[rowOff + c] + depthMargin) {
          this.stats.visible += 1;
          return true;
        }
      }
    }

    this.stats.occlusionCulled += 1;
    return false;
  }
}
