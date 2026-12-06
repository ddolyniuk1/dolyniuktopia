import * as THREE from 'three';

/**
 * Reusable 3D particle & celebration VFX manager.
 * Pools & caches GPU materials by color/type to avoid runtime shader compiles and GC spikes on mobile.
 */
export class Effects {
  constructor(scene, { maxParticles = 150 } = {}) {
    this.group = new THREE.Group();
    this.group.name = 'EffectsGroup';
    scene.add(this.group);
    this.particles = [];
    this.rings = [];
    this.maxParticles = maxParticles;

    this._confettiGeo = new THREE.BoxGeometry(0.16, 0.16, 0.04);
    this._starGeo = new THREE.OctahedronGeometry(0.16, 0);
    this._bubbleGeo = new THREE.SphereGeometry(0.14, 10, 10);
    this._ringGeo = new THREE.RingGeometry(0.35, 0.55, 28);

    this._matCache = new Map();
    this._starMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      metalness: 0.5,
      roughness: 0.2
    });
  }

  _getCachedMat(prefix, hex, factory) {
    const key = `${prefix}:${hex}`;
    let mat = this._matCache.get(key);
    if (!mat) {
      mat = factory(hex);
      this._matCache.set(key, mat);
    }
    return mat;
  }

  _trimOverflow(incoming) {
    const excess = this.particles.length + incoming - this.maxParticles;
    if (excess <= 0) return;
    const drop = Math.min(excess, this.particles.length);
    for (let i = 0; i < drop; i++) {
      const oldest = this.particles.shift();
      this.group.remove(oldest.mesh);
    }
  }

  burstConfetti(origin = new THREE.Vector3(0, 2, 0), colors = null, count = 28) {
    const palette = colors || [0xfacc15, 0x22c55e, 0x38bdf8, 0xf97316, 0xec4899, 0xa855f7];
    this._trimOverflow(count);
    for (let i = 0; i < count; i++) {
      const hex = palette[i % palette.length];
      const mat = this._getCachedMat('confetti', hex, (c) =>
        new THREE.MeshStandardMaterial({
          color: c,
          roughness: 0.35,
          metalness: 0.15,
          emissive: c,
          emissiveIntensity: 0.25
        })
      );
      const mesh = new THREE.Mesh(this._confettiGeo, mat);
      mesh.position.copy(origin);
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.2 + Math.random() * 4.5;
      const vx = Math.cos(angle) * speed;
      const vz = Math.sin(angle) * speed;
      const vy = 3.5 + Math.random() * 5;
      this.group.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(vx, vy, vz),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 10
        ),
        gravity: -11,
        life: 1.45 + Math.random() * 0.55,
        maxLife: 1.95,
        scaleDecay: true
      });
    }
  }

  burstSlime(origin = new THREE.Vector3(0, 1.5, 0), count = 18) {
    const palette = [0x4ade80, 0x22c55e, 0xa3e635, 0x86efac];
    this._trimOverflow(count);
    for (let i = 0; i < count; i++) {
      const hex = palette[i % palette.length];
      const mat = this._getCachedMat('slime', hex, (c) =>
        new THREE.MeshStandardMaterial({
          color: c,
          emissive: 0x22c55e,
          emissiveIntensity: 0.55,
          roughness: 0.2
        })
      );
      const mesh = new THREE.Mesh(this._bubbleGeo, mat);
      mesh.position.copy(origin);
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 2.8;
      this.group.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(angle) * speed, 2.8 + Math.random() * 3.5, Math.sin(angle) * speed),
        rotVel: new THREE.Vector3(0, 0, 0),
        gravity: -6.5,
        life: 1.15 + Math.random() * 0.4,
        maxLife: 1.45,
        scaleDecay: true
      });
    }
  }

  burstStars(origin = new THREE.Vector3(0, 2, 0), count = 14) {
    this._trimOverflow(count);
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this._starGeo, this._starMat);
      mesh.position.copy(origin);
      const angle = (i / count) * Math.PI * 2;
      const speed = 2.5 + Math.random() * 2.5;
      this.group.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(angle) * speed, 2.8 + Math.random() * 3, Math.sin(angle) * speed),
        rotVel: new THREE.Vector3(4, 6, 3),
        gravity: -8.5,
        life: 1.2,
        maxLife: 1.2,
        scaleDecay: true
      });
    }
  }

  burstSeismicRing(origin = new THREE.Vector3(0, 0.08, 0), color = 0x34d399, maxScale = 6) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9
    });
    const ring = new THREE.Mesh(this._ringGeo, mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(origin.x, Math.max(0.06, origin.y), origin.z);
    this.group.add(ring);
    this.rings.push({
      mesh: ring,
      age: 0,
      duration: 0.72,
      maxScale
    });
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.group.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y += p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.rotVel.x * dt;
      p.mesh.rotation.y += p.rotVel.y * dt;
      p.mesh.rotation.z += p.rotVel.z * dt;
      if (p.scaleDecay) {
        const s = Math.max(0.05, Math.min(1, p.life / (p.maxLife * 0.45)));
        p.mesh.scale.setScalar(s);
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.age += dt;
      const t = r.age / r.duration;
      if (t >= 1) {
        this.group.remove(r.mesh);
        r.mesh.material.dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const scale = 1 + t * r.maxScale;
      r.mesh.scale.setScalar(scale);
      r.mesh.material.opacity = (1 - t) * 0.88;
    }
  }

  clear() {
    for (const p of this.particles) {
      this.group.remove(p.mesh);
    }
    this.particles = [];
    for (const r of this.rings) {
      this.group.remove(r.mesh);
      r.mesh.material.dispose();
    }
    this.rings = [];
  }
}
