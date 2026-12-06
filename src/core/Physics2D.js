import * as THREE from 'three';

/**
 * Self-contained 2D Rigid-Body Physics Engine for Dolyniuktopia's shape & physics puzzles.
 * Operates in the Three.js XY plane (Z = 0, +Y up).
 * Supports circles, convex polygons (boxes/triangles/wedges), capsules, multi-shape compound
 * rigid bodies (for freehand Q-style drawn strokes & cups), pin joints (seesaws),
 * stacked-tower SAT manifold clipping, and radial explosions.
 */

const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _planeZ0 = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const _hitPt = new THREE.Vector3();

/** Projects a pointer event onto the Z = 0 physics plane in Three.js world coordinates. */
export function projectPointerToZ0(clientX, clientY, domElement, camera) {
  const rect = domElement.getBoundingClientRect();
  _ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  _ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  _raycaster.setFromCamera(_ndc, camera);
  if (_raycaster.ray.intersectPlane(_planeZ0, _hitPt)) {
    return { x: _hitPt.x, y: _hitPt.y };
  }
  return null;
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function closestPointOnSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-10) return { x: ax, y: ay, t: 0 };
  const t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
  return { x: ax + abx * t, y: ay + aby * t, t };
}

function closestPointsBetweenSegments(a1x, a1y, a2x, a2y, b1x, b1y, b2x, b2y) {
  // Check endpoint-to-segment distances (exact for non-intersecting segments) and intersection
  const d1x = a2x - a1x, d1y = a2y - a1y;
  const d2x = b2x - b1x, d2y = b2y - b1y;
  const denom = d1x * d2y - d1y * d2x;
  if (Math.abs(denom) > 1e-8) {
    const rx = b1x - a1x, ry = b1y - a1y;
    const t = (rx * d2y - ry * d2x) / denom;
    const u = (rx * d1y - ry * d1x) / denom;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
      const ix = a1x + t * d1x;
      const iy = a1y + t * d1y;
      return { ax: ix, ay: iy, bx: ix, by: iy, distSq: 0 };
    }
  }

  let best = null;
  const test = (ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay;
    const d2 = dx * dx + dy * dy;
    if (!best || d2 < best.distSq) {
      best = { ax, ay, bx, by, distSq: d2 };
    }
  };
  let p = closestPointOnSegment(a1x, a1y, b1x, b1y, b2x, b2y);
  test(a1x, a1y, p.x, p.y);
  p = closestPointOnSegment(a2x, a2y, b1x, b1y, b2x, b2y);
  test(a2x, a2y, p.x, p.y);
  p = closestPointOnSegment(b1x, b1y, a1x, a1y, a2x, a2y);
  test(p.x, p.y, b1x, b1y);
  p = closestPointOnSegment(b2x, b2y, a1x, a1y, a2x, a2y);
  test(p.x, p.y, b2x, b2y);
  return best;
}

function ensureCCW(verts) {
  let area2 = 0;
  for (let i = 0; i < verts.length; i++) {
    const a = verts[i];
    const b = verts[(i + 1) % verts.length];
    area2 += a.x * b.y - b.x * a.y;
  }
  return area2 < 0 ? [...verts].reverse() : verts.map((v) => ({ x: v.x, y: v.y }));
}

function polygonAreaAndInertia(verts, density = 1) {
  const v = ensureCCW(verts);
  let area2 = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < v.length; i++) {
    const a = v[i];
    const b = v[(i + 1) % v.length];
    const cross = a.x * b.y - b.x * a.y;
    area2 += cross;
    cx += (a.x + b.x) * cross;
    cy += (a.y + b.y) * cross;
  }
  const area = Math.max(0.01, Math.abs(area2) * 0.5);
  if (Math.abs(area2) > 1e-8) {
    cx /= 3 * area2;
    cy /= 3 * area2;
  }
  let inertiaNum = 0;
  for (let i = 0; i < v.length; i++) {
    const ax = v[i].x - cx, ay = v[i].y - cy;
    const bx = v[(i + 1) % v.length].x - cx, by = v[(i + 1) % v.length].y - cy;
    const cross = Math.abs(ax * by - bx * ay);
    inertiaNum += cross * (ax * ax + ax * bx + bx * bx + ay * ay + ay * by + by * by);
  }
  const mass = area * density;
  const inertia = (density / 12) * inertiaNum;
  return { area, mass, inertia: Math.max(0.02, inertia), cx, cy, verts: v };
}

function makeBoxVerts(w, h, ox = 0, oy = 0) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  return [
    { x: ox - hw, y: oy - hh },
    { x: ox + hw, y: oy - hh },
    { x: ox + hw, y: oy + hh },
    { x: ox - hw, y: oy + hh }
  ];
}

export class RigidBody {
  constructor({
    x = 0,
    y = 0,
    angle = 0,
    shapes = [],
    isStatic = false,
    density = 1.0,
    mass = null,
    restitution = 0.22,
    friction = 0.58,
    linearDamping = 0.012,
    angularDamping = 0.035,
    gravityScale = 1.0,
    userData = {}
  } = {}) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = angle;
    this.omega = 0;

    this.isStatic = isStatic;
    this.restitution = restitution;
    this.friction = friction;
    this.linearDamping = linearDamping;
    this.angularDamping = angularDamping;
    this.gravityScale = gravityScale;
    this.userData = userData;
    this.alive = true;
    this.mesh = null;

    this.shapes = shapes;
    this.worldShapes = [];
    this.aabb = { minX: 0, minY: 0, maxX: 0, maxY: 0 };

    if (isStatic) {
      this.mass = 0;
      this.invMass = 0;
      this.inertia = 0;
      this.invInertia = 0;
    } else {
      let totalMass = 0;
      let totalInertia = 0;
      for (const s of shapes) {
        if (s.type === 'circle') {
          const m = Math.PI * s.r * s.r * density;
          const i0 = 0.5 * m * s.r * s.r;
          const d2 = (s.x || 0) ** 2 + (s.y || 0) ** 2;
          totalMass += m;
          totalInertia += i0 + m * d2;
        } else if (s.type === 'capsule') {
          const len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
          const area = len * (2 * s.r) + Math.PI * s.r * s.r;
          const m = Math.max(0.05, area * density);
          const mx = (s.x1 + s.x2) * 0.5;
          const my = (s.y1 + s.y2) * 0.5;
          const i0 = (m / 12) * (len * len + 4 * s.r * s.r);
          totalMass += m;
          totalInertia += i0 + m * (mx * mx + my * my);
        } else if (s.type === 'poly') {
          const props = polygonAreaAndInertia(s.verts, density);
          totalMass += props.mass;
          totalInertia += props.inertia + props.mass * (props.cx * props.cx + props.cy * props.cy);
        }
      }
      if (mass !== null && totalMass > 0) {
        const scale = mass / totalMass;
        totalMass = mass;
        totalInertia *= scale;
      }
      this.mass = Math.max(0.08, totalMass);
      this.invMass = 1 / this.mass;
      this.inertia = Math.max(0.04, totalInertia);
      this.invInertia = 1 / this.inertia;
    }

    this.updateWorldShapes();
  }

  updateWorldShapes() {
    const c = Math.cos(this.angle);
    const s = Math.sin(this.angle);
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    if (this.worldShapes.length !== this.shapes.length) {
      this.worldShapes = new Array(this.shapes.length);
    }

    for (let idx = 0; idx < this.shapes.length; idx++) {
      const sh = this.shapes[idx];
      if (sh.type === 'circle') {
        const wx = this.x + (sh.x || 0) * c - (sh.y || 0) * s;
        const wy = this.y + (sh.x || 0) * s + (sh.y || 0) * c;
        this.worldShapes[idx] = { type: 'circle', x: wx, y: wy, r: sh.r };
        if (wx - sh.r < minX) minX = wx - sh.r;
        if (wy - sh.r < minY) minY = wy - sh.r;
        if (wx + sh.r > maxX) maxX = wx + sh.r;
        if (wy + sh.r > maxY) maxY = wy + sh.r;
      } else if (sh.type === 'capsule') {
        const x1 = this.x + sh.x1 * c - sh.y1 * s;
        const y1 = this.y + sh.x1 * s + sh.y1 * c;
        const x2 = this.x + sh.x2 * c - sh.y2 * s;
        const y2 = this.y + sh.x2 * s + sh.y2 * c;
        this.worldShapes[idx] = { type: 'capsule', x1, y1, x2, y2, r: sh.r };
        minX = Math.min(minX, x1 - sh.r, x2 - sh.r);
        minY = Math.min(minY, y1 - sh.r, y2 - sh.r);
        maxX = Math.max(maxX, x1 + sh.r, x2 + sh.r);
        maxY = Math.max(maxY, y1 + sh.r, y2 + sh.r);
      } else if (sh.type === 'poly') {
        const wv = new Array(sh.verts.length);
        const wn = new Array(sh.verts.length);
        for (let i = 0; i < sh.verts.length; i++) {
          const lv = sh.verts[i];
          const wx = this.x + lv.x * c - lv.y * s;
          const wy = this.y + lv.x * s + lv.y * c;
          wv[i] = { x: wx, y: wy };
          if (wx < minX) minX = wx;
          if (wy < minY) minY = wy;
          if (wx > maxX) maxX = wx;
          if (wy > maxY) maxY = wy;
        }
        for (let i = 0; i < wv.length; i++) {
          const a = wv[i];
          const b = wv[(i + 1) % wv.length];
          const ex = b.x - a.x;
          const ey = b.y - a.y;
          const len = Math.hypot(ex, ey) || 1;
          // Outward normal for CCW polygon is (ey, -ex)
          wn[i] = { x: ey / len, y: -ex / len };
        }
        this.worldShapes[idx] = { type: 'poly', verts: wv, normals: wn };
      }
    }

    this.aabb.minX = minX;
    this.aabb.minY = minY;
    this.aabb.maxX = maxX;
    this.aabb.maxY = maxY;
  }

  syncMesh() {
    if (!this.mesh) return;
    this.mesh.position.x = this.x;
    this.mesh.position.y = this.y;
    this.mesh.rotation.z = this.angle;
  }
}

// --- Narrowphase collision helpers (normals always point from A -> B) ---

function collideCircleCircle(a, b, out) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const rSum = a.r + b.r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= rSum * rSum) return;
  const dist = Math.sqrt(d2);
  const nx = dist > 1e-6 ? dx / dist : 0;
  const ny = dist > 1e-6 ? dy / dist : 1;
  const depth = rSum - dist;
  out.push({
    nx,
    ny,
    depth,
    px: a.x + nx * (a.r - depth * 0.5),
    py: a.y + ny * (a.r - depth * 0.5)
  });
}

function collideCircleCapsule(c, cap, out) {
  const cp = closestPointOnSegment(c.x, c.y, cap.x1, cap.y1, cap.x2, cap.y2);
  collideCircleCircle(c, { x: cp.x, y: cp.y, r: cap.r }, out);
}

function collideCapsuleCapsule(a, b, out) {
  const res = closestPointsBetweenSegments(a.x1, a.y1, a.x2, a.y2, b.x1, b.y1, b.x2, b.y2);
  const rSum = a.r + b.r;
  if (res.distSq >= rSum * rSum) return;
  const dist = Math.sqrt(res.distSq);
  let nx, ny;
  if (dist > 1e-6) {
    nx = (res.bx - res.ax) / dist;
    ny = (res.by - res.ay) / dist;
  } else {
    // Fallback perpendicular to segment A
    const ex = a.x2 - a.x1, ey = a.y2 - a.y1;
    const len = Math.hypot(ex, ey) || 1;
    nx = -ey / len;
    ny = ex / len;
  }
  const depth = rSum - dist;
  out.push({
    nx,
    ny,
    depth,
    px: res.ax + nx * (a.r - depth * 0.5),
    py: res.ay + ny * (a.r - depth * 0.5)
  });
}

function collideCirclePoly(circle, poly, out) {
  const verts = poly.verts;
  const normals = poly.normals;
  let maxSep = -Infinity;
  let bestEdge = 0;

  for (let i = 0; i < verts.length; i++) {
    const sep = (circle.x - verts[i].x) * normals[i].x + (circle.y - verts[i].y) * normals[i].y;
    if (sep > circle.r) return;
    if (sep > maxSep) {
      maxSep = sep;
      bestEdge = i;
    }
  }

  // If circle center is inside polygon
  if (maxSep <= 0) {
    const n = normals[bestEdge];
    // Normal from circle(A) -> poly(B) is -n
    out.push({
      nx: -n.x,
      ny: -n.y,
      depth: circle.r - maxSep,
      px: circle.x,
      py: circle.y
    });
    return;
  }

  // Closest point on polygon boundary
  let bestDistSq = Infinity;
  let cpx = verts[0].x, cpy = verts[0].y;
  for (let i = 0; i < verts.length; i++) {
    const a = verts[i];
    const b = verts[(i + 1) % verts.length];
    const p = closestPointOnSegment(circle.x, circle.y, a.x, a.y, b.x, b.y);
    const dx = p.x - circle.x;
    const dy = p.y - circle.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      cpx = p.x;
      cpy = p.y;
    }
  }

  if (bestDistSq >= circle.r * circle.r) return;
  const dist = Math.sqrt(bestDistSq);
  const nx = dist > 1e-6 ? (cpx - circle.x) / dist : -normals[bestEdge].x;
  const ny = dist > 1e-6 ? (cpy - circle.y) / dist : -normals[bestEdge].y;
  out.push({
    nx,
    ny,
    depth: circle.r - dist,
    px: cpx,
    py: cpy
  });
}

function collideCapsulePoly(cap, poly, out) {
  // Sample endpoints + midpoint + closest point to polygon edges for solid multi-point resting
  const pts = [
    { x: cap.x1, y: cap.y1 },
    { x: cap.x2, y: cap.y2 }
  ];
  // Also find closest point on capsule to each polygon vertex so corners catch the middle of a drawn beam
  for (let i = 0; i < poly.verts.length; i++) {
    const v = poly.verts[i];
    const cp = closestPointOnSegment(v.x, v.y, cap.x1, cap.y1, cap.x2, cap.y2);
    if (cp.t > 0.05 && cp.t < 0.95) {
      pts.push({ x: cp.x, y: cp.y });
    }
  }
  const tmp = [];
  for (const pt of pts) {
    collideCirclePoly({ x: pt.x, y: pt.y, r: cap.r }, poly, tmp);
  }
  // Keep up to 2 deepest spatially separated contacts
  tmp.sort((a, b) => b.depth - a.depth);
  let kept = 0;
  for (const c of tmp) {
    if (kept === 0) {
      out.push(c);
      kept++;
    } else {
      const prev = out[out.length - 1];
      if (Math.hypot(c.px - prev.px, c.py - prev.py) > 0.12) {
        out.push(c);
        kept++;
        break;
      }
    }
  }
}

function findMinSeparation(polyA, polyB) {
  let bestSep = -Infinity;
  let bestEdge = 0;
  for (let i = 0; i < polyA.verts.length; i++) {
    const va = polyA.verts[i];
    const n = polyA.normals[i];
    let minProj = Infinity;
    for (let j = 0; j < polyB.verts.length; j++) {
      const vb = polyB.verts[j];
      const proj = (vb.x - va.x) * n.x + (vb.y - va.y) * n.y;
      if (proj < minProj) minProj = proj;
    }
    if (minProj > bestSep) {
      bestSep = minProj;
      bestEdge = i;
    }
  }
  return { sep: bestSep, edge: bestEdge };
}

function clipSegmentToLine(vIn, nx, ny, offset) {
  const vOut = [];
  const d0 = vIn[0].x * nx + vIn[0].y * ny - offset;
  const d1 = vIn[1].x * nx + vIn[1].y * ny - offset;
  if (d0 <= 0) vOut.push(vIn[0]);
  if (d1 <= 0) vOut.push(vIn[1]);
  if (d0 * d1 < 0) {
    const alpha = d0 / (d0 - d1);
    vOut.push({
      x: vIn[0].x + alpha * (vIn[1].x - vIn[0].x),
      y: vIn[0].y + alpha * (vIn[1].y - vIn[0].y)
    });
  }
  return vOut;
}

function collidePolyPoly(polyA, polyB, out) {
  const resA = findMinSeparation(polyA, polyB);
  if (resA.sep > 0) return;
  const resB = findMinSeparation(polyB, polyA);
  if (resB.sep > 0) return;

  let refPoly, incPoly, refEdge, flip;
  // Slight bias to avoid reference axis flipping on stacked boxes
  if (resB.sep > resA.sep + 0.004) {
    refPoly = polyB;
    incPoly = polyA;
    refEdge = resB.edge;
    flip = true;
  } else {
    refPoly = polyA;
    incPoly = polyB;
    refEdge = resA.edge;
    flip = false;
  }

  const refNormal = refPoly.normals[refEdge];
  const v1 = refPoly.verts[refEdge];
  const v2 = refPoly.verts[(refEdge + 1) % refPoly.verts.length];

  // Find most anti-parallel incident edge
  let incEdge = 0;
  let minDot = Infinity;
  for (let i = 0; i < incPoly.normals.length; i++) {
    const dot = incPoly.normals[i].x * refNormal.x + incPoly.normals[i].y * refNormal.y;
    if (dot < minDot) {
      minDot = dot;
      incEdge = i;
    }
  }

  let clipPts = [
    incPoly.verts[incEdge],
    incPoly.verts[(incEdge + 1) % incPoly.verts.length]
  ];

  // Edge tangent from v1 -> v2
  let tx = v2.x - v1.x;
  let ty = v2.y - v1.y;
  const tLen = Math.hypot(tx, ty) || 1;
  tx /= tLen;
  ty /= tLen;

  // Clip against side planes of reference edge
  clipPts = clipSegmentToLine(clipPts, -tx, -ty, -(v1.x * tx + v1.y * ty));
  if (clipPts.length < 2) return;
  clipPts = clipSegmentToLine(clipPts, tx, ty, v2.x * tx + v2.y * ty);
  if (clipPts.length < 2) return;

  const refOffset = v1.x * refNormal.x + v1.y * refNormal.y;
  const nx = flip ? -refNormal.x : refNormal.x;
  const ny = flip ? -refNormal.y : refNormal.y;

  for (const cp of clipPts) {
    const sep = cp.x * refNormal.x + cp.y * refNormal.y - refOffset;
    if (sep <= 0.002) {
      out.push({
        nx,
        ny,
        depth: Math.max(0, -sep),
        px: cp.x,
        py: cp.y
      });
    }
  }
}

function flipContacts(arr, startIdx) {
  for (let i = startIdx; i < arr.length; i++) {
    arr[i].nx = -arr[i].nx;
    arr[i].ny = -arr[i].ny;
  }
}

function collideShapePair(sa, sb, out) {
  const start = out.length;
  if (sa.type === 'circle' && sb.type === 'circle') {
    collideCircleCircle(sa, sb, out);
  } else if (sa.type === 'circle' && sb.type === 'capsule') {
    collideCircleCapsule(sa, sb, out);
  } else if (sa.type === 'capsule' && sb.type === 'circle') {
    collideCircleCapsule(sb, sa, out);
    flipContacts(out, start);
  } else if (sa.type === 'capsule' && sb.type === 'capsule') {
    collideCapsuleCapsule(sa, sb, out);
  } else if (sa.type === 'circle' && sb.type === 'poly') {
    collideCirclePoly(sa, sb, out);
  } else if (sa.type === 'poly' && sb.type === 'circle') {
    collideCirclePoly(sb, sa, out);
    flipContacts(out, start);
  } else if (sa.type === 'capsule' && sb.type === 'poly') {
    collideCapsulePoly(sa, sb, out);
  } else if (sa.type === 'poly' && sb.type === 'capsule') {
    collideCapsulePoly(sb, sa, out);
    flipContacts(out, start);
  } else if (sa.type === 'poly' && sb.type === 'poly') {
    collidePolyPoly(sa, sb, out);
  }
}

export class PhysicsWorld {
  constructor({ gravityY = -16.5, substeps = 4, iterations = 10 } = {}) {
    this.gravityY = gravityY;
    this.substeps = substeps;
    this.iterations = iterations;
    this.bodies = [];
    this.pinJoints = [];
    this.onCollision = null;
  }

  clear() {
    this.bodies = [];
    this.pinJoints = [];
  }

  addBody(body) {
    this.bodies.push(body);
    return body;
  }

  removeBody(body) {
    body.alive = false;
    const idx = this.bodies.indexOf(body);
    if (idx !== -1) this.bodies.splice(idx, 1);
    this.pinJoints = this.pinJoints.filter((j) => j.body !== body);
  }

  addCircle(x, y, r, opts = {}) {
    return this.addBody(
      new RigidBody({
        x,
        y,
        shapes: [{ type: 'circle', x: 0, y: 0, r }],
        ...opts
      })
    );
  }

  addBox(x, y, w, h, opts = {}) {
    return this.addBody(
      new RigidBody({
        x,
        y,
        shapes: [{ type: 'poly', verts: makeBoxVerts(w, h) }],
        ...opts
      })
    );
  }

  addPolygon(x, y, localVerts, opts = {}) {
    const props = polygonAreaAndInertia(localVerts, opts.density ?? 1.0);
    const centered = props.verts.map((v) => ({ x: v.x - props.cx, y: v.y - props.cy }));
    return this.addBody(
      new RigidBody({
        x: x + props.cx,
        y: y + props.cy,
        shapes: [{ type: 'poly', verts: centered }],
        ...opts
      })
    );
  }

  /**
   * Builds a compound rigid body from world-space sub-shapes (e.g., capsules from a drawn stroke,
   * or multiple boxes forming an L/T/U shape). Automatically computes true center of mass!
   */
  addCompoundFromWorldShapes(worldShapes, opts = {}) {
    const density = opts.density ?? 1.0;
    let totalMass = 0;
    let cx = 0;
    let cy = 0;

    for (const s of worldShapes) {
      if (s.type === 'circle') {
        const m = Math.PI * s.r * s.r * density;
        cx += s.x * m;
        cy += s.y * m;
        totalMass += m;
      } else if (s.type === 'capsule') {
        const len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
        const m = Math.max(0.05, (len * 2 * s.r + Math.PI * s.r * s.r) * density);
        cx += ((s.x1 + s.x2) * 0.5) * m;
        cy += ((s.y1 + s.y2) * 0.5) * m;
        totalMass += m;
      } else if (s.type === 'poly') {
        const props = polygonAreaAndInertia(s.verts, density);
        cx += props.cx * props.mass;
        cy += props.cy * props.mass;
        totalMass += props.mass;
      }
    }

    if (totalMass > 1e-6) {
      cx /= totalMass;
      cy /= totalMass;
    }

    const localShapes = worldShapes.map((s) => {
      if (s.type === 'circle') {
        return { type: 'circle', x: s.x - cx, y: s.y - cy, r: s.r };
      }
      if (s.type === 'capsule') {
        return { type: 'capsule', x1: s.x1 - cx, y1: s.y1 - cy, x2: s.x2 - cx, y2: s.y2 - cy, r: s.r };
      }
      if (s.type === 'poly') {
        return {
          type: 'poly',
          verts: ensureCCW(s.verts).map((v) => ({ x: v.x - cx, y: v.y - cy }))
        };
      }
      return s;
    });

    return this.addBody(
      new RigidBody({
        x: cx,
        y: cy,
        shapes: localShapes,
        ...opts
      })
    );
  }

  /** Pins a local point of `body` to a fixed world coordinate (great for seesaws & pendulums!). */
  addPinJoint(body, worldX, worldY) {
    const dx = worldX - body.x;
    const dy = worldY - body.y;
    const c = Math.cos(-body.angle);
    const s = Math.sin(-body.angle);
    const joint = {
      body,
      localX: dx * c - dy * s,
      localY: dx * s + dy * c,
      worldX,
      worldY
    };
    this.pinJoints.push(joint);
    return joint;
  }

  applyExplosion(cx, cy, radius, strength) {
    for (const b of this.bodies) {
      if (b.isStatic || !b.alive) continue;
      const dx = b.x - cx;
      const dy = b.y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > radius || dist < 1e-4) continue;
      const falloff = 1 - dist / radius;
      const imp = strength * falloff * falloff;
      b.vx += (dx / dist) * imp * b.invMass;
      b.vy += ((dy / dist) * 0.85 + 0.35) * imp * b.invMass;
      b.omega += (Math.random() - 0.5) * 8 * falloff;
    }
  }

  step(dt) {
    const clampedDt = Math.min(dt, 0.04);
    const subDt = clampedDt / this.substeps;
    const reportedPairs = new Set();

    for (let s = 0; s < this.substeps; s++) {
      // 1. Integrate forces
      for (const b of this.bodies) {
        if (b.isStatic || !b.alive) continue;
        b.vy += this.gravityY * b.gravityScale * subDt;
        const linDamp = Math.max(0, 1 - b.linearDamping * subDt * 60);
        const angDamp = Math.max(0, 1 - b.angularDamping * subDt * 60);
        b.vx *= linDamp;
        b.vy *= linDamp;
        b.omega *= angDamp;
      }

      // 2. Update world shapes & gather contacts
      for (const b of this.bodies) b.updateWorldShapes();

      const contacts = [];
      const n = this.bodies.length;
      for (let i = 0; i < n; i++) {
        const a = this.bodies[i];
        if (!a.alive) continue;
        for (let j = i + 1; j < n; j++) {
          const b = this.bodies[j];
          if (!b.alive) continue;
          if (a.isStatic && b.isStatic) continue;

          // Broadphase AABB
          if (
            a.aabb.maxX < b.aabb.minX ||
            a.aabb.minX > b.aabb.maxX ||
            a.aabb.maxY < b.aabb.minY ||
            a.aabb.minY > b.aabb.maxY
          ) {
            continue;
          }

          const pairContacts = [];
          for (const sa of a.worldShapes) {
            for (const sb of b.worldShapes) {
              collideShapePair(sa, sb, pairContacts);
            }
          }

          if (pairContacts.length > 0) {
            for (const c of pairContacts) {
              contacts.push({
                a,
                b,
                nx: c.nx,
                ny: c.ny,
                depth: c.depth,
                px: c.px,
                py: c.py,
                restitution: Math.max(a.restitution, b.restitution),
                friction: Math.sqrt(a.friction * b.friction),
                jN: 0,
                jT: 0
              });
            }

            // Compute impact speed once per pair per frame for callbacks
            if (this.onCollision) {
              const pairKey = i * 4096 + j;
              if (!reportedPairs.has(pairKey)) {
                const c0 = pairContacts[0];
                const rAx = c0.px - a.x, rAy = c0.py - a.y;
                const rBx = c0.px - b.x, rBy = c0.py - b.y;
                const rvx = (b.vx - b.omega * rBy) - (a.vx - a.omega * rAy);
                const rvy = (b.vy + b.omega * rBx) - (a.vy + a.omega * rAx);
                const closingSpeed = -(rvx * c0.nx + rvy * c0.ny);
                if (closingSpeed > 0.35) {
                  reportedPairs.add(pairKey);
                  this.onCollision(a, b, closingSpeed, c0);
                }
              }
            }
          }
        }
      }

      // 3. Sequential impulse velocity solver
      for (let iter = 0; iter < this.iterations; iter++) {
        for (const c of contacts) {
          const { a, b, nx, ny, px, py } = c;
          const rAx = px - a.x, rAy = py - a.y;
          const rBx = px - b.x, rBy = py - b.y;

          const vAx = a.vx - a.omega * rAy;
          const vAy = a.vy + a.omega * rAx;
          const vBx = b.vx - b.omega * rBy;
          const vBy = b.vy + b.omega * rBx;

          const rvx = vBx - vAx;
          const rvy = vBy - vAy;
          const velAlongNormal = rvx * nx + rvy * ny;

          const rACrossN = rAx * ny - rAy * nx;
          const rBCrossN = rBx * ny - rBy * nx;
          const invMassSum =
            a.invMass +
            b.invMass +
            rACrossN * rACrossN * a.invInertia +
            rBCrossN * rBCrossN * b.invInertia;
          if (invMassSum <= 1e-8) continue;

          // Suppress tiny bounce jitter on resting contacts
          const e = velAlongNormal < -1.1 ? c.restitution : 0;
          let dJn = -(1 + e) * velAlongNormal / invMassSum;
          const prevJn = c.jN;
          c.jN = Math.max(0, prevJn + dJn);
          dJn = c.jN - prevJn;

          const impX = dJn * nx;
          const impY = dJn * ny;
          a.vx -= impX * a.invMass;
          a.vy -= impY * a.invMass;
          a.omega -= (rAx * impY - rAy * impX) * a.invInertia;
          b.vx += impX * b.invMass;
          b.vy += impY * b.invMass;
          b.omega += (rBx * impY - rBy * impX) * b.invInertia;

          // Coulomb friction impulse
          const vAx2 = a.vx - a.omega * rAy;
          const vAy2 = a.vy + a.omega * rAx;
          const vBx2 = b.vx - b.omega * rBy;
          const vBy2 = b.vy + b.omega * rBx;
          const rvx2 = vBx2 - vAx2;
          const rvy2 = vBy2 - vAy2;

          let tx = -ny;
          let ty = nx;
          const velAlongT = rvx2 * tx + rvy2 * ty;
          const rACrossT = rAx * ty - rAy * tx;
          const rBCrossT = rBx * ty - rBy * tx;
          const invMassT =
            a.invMass +
            b.invMass +
            rACrossT * rACrossT * a.invInertia +
            rBCrossT * rBCrossT * b.invInertia;
          if (invMassT <= 1e-8) continue;

          let dJt = -velAlongT / invMassT;
          const maxF = c.friction * c.jN;
          const prevJt = c.jT;
          c.jT = clamp(prevJt + dJt, -maxF, maxF);
          dJt = c.jT - prevJt;

          const fX = dJt * tx;
          const fY = dJt * ty;
          a.vx -= fX * a.invMass;
          a.vy -= fY * a.invMass;
          a.omega -= (rAx * fY - rAy * fX) * a.invInertia;
          b.vx += fX * b.invMass;
          b.vy += fY * b.invMass;
          b.omega += (rBx * fY - rBy * fX) * b.invInertia;
        }

        // Pin joints (seesaws / pendulums)
        for (const j of this.pinJoints) {
          const b = j.body;
          if (!b.alive || b.isStatic) continue;
          const cos = Math.cos(b.angle);
          const sin = Math.sin(b.angle);
          const rx = j.localX * cos - j.localY * sin;
          const ry = j.localX * sin + j.localY * cos;
          const wx = b.x + rx;
          const wy = b.y + ry;
          const errX = j.worldX - wx;
          const errY = j.worldY - wy;
          const pvx = b.vx - b.omega * ry;
          const pvy = b.vy + b.omega * rx;
          const biasX = (errX * 0.25) / subDt;
          const biasY = (errY * 0.25) / subDt;
          // 2x2 K matrix inverse for point constraint
          const k11 = b.invMass + ry * ry * b.invInertia;
          const k22 = b.invMass + rx * rx * b.invInertia;
          const k12 = -rx * ry * b.invInertia;
          const det = k11 * k22 - k12 * k12;
          if (Math.abs(det) < 1e-8) continue;
          const rhsX = biasX - pvx;
          const rhsY = biasY - pvy;
          const ix = (k22 * rhsX - k12 * rhsY) / det;
          const iy = (-k12 * rhsX + k11 * rhsY) / det;
          b.vx += ix * b.invMass;
          b.vy += iy * b.invMass;
          b.omega += (rx * iy - ry * ix) * b.invInertia;
        }
      }

      // 4. Integrate positions
      for (const b of this.bodies) {
        if (b.isStatic || !b.alive) continue;
        b.x += b.vx * subDt;
        b.y += b.vy * subDt;
        b.angle += b.omega * subDt;
      }

      // 5. Positional correction (Baumgarte slop)
      const slop = 0.008;
      const percent = 0.45;
      for (const c of contacts) {
        const { a, b, nx, ny, depth } = c;
        const invSum = a.invMass + b.invMass;
        if (invSum <= 0) continue;
        const corr = (Math.max(depth - slop, 0) / invSum) * percent;
        a.x -= nx * corr * a.invMass;
        a.y -= ny * corr * a.invMass;
        b.x += nx * corr * b.invMass;
        b.y += ny * corr * b.invMass;
      }

      // Snap pin joints gently to eliminate drift
      for (const j of this.pinJoints) {
        const b = j.body;
        if (!b.alive || b.isStatic) continue;
        const cos = Math.cos(b.angle);
        const sin = Math.sin(b.angle);
        const rx = j.localX * cos - j.localY * sin;
        const ry = j.localX * sin + j.localY * cos;
        b.x += (j.worldX - (b.x + rx)) * 0.5;
        b.y += (j.worldY - (b.y + ry)) * 0.5;
      }
    }

    // Final mesh sync
    for (const b of this.bodies) {
      b.updateWorldShapes();
      b.syncMesh();
    }
  }
}
