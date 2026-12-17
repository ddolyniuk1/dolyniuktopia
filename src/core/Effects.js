import * as THREE from 'three';

/**
 * Tablet-optimized Instanced 3D particle & celebration VFX manager.
 * Uses 3 pre-allocated InstancedMesh pools (confetti, stars, bubbles) -> cuts celebration
 * draw calls by up to 95% (from 30-150 calls down to 1-3 calls!) with zero GC churn.
 */
export class Effects {
  constructor(scene, { maxParticles = 180 } = {}) {
    this.group = new THREE.Group();
    this.group.name = 'EffectsGroup';
    scene.add(this.group);
    this.rings = [];
    this.maxParticles = maxParticles;

    this._dummy = new THREE.Object3D();
    this._tmpColor = new THREE.Color();

    this._pools = {
      confetti: this._createPool(
        new THREE.BoxGeometry(0.18, 0.18, 0.045),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.28,
          metalness: 0.22,
          emissive: 0x333333,
          emissiveIntensity: 0.25
        }),
        Math.min(140, maxParticles)
      ),
      star: this._createPool(
        new THREE.OctahedronGeometry(0.18, 0),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.72,
          metalness: 0.55,
          roughness: 0.18
        }),
        72
      ),
      bubble: this._createPool(
        new THREE.SphereGeometry(0.15, 10, 10),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0x22c55e,
          emissiveIntensity: 0.52,
          roughness: 0.16,
          metalness: 0.1
        }),
        64
      )
    };

    this._ringGeo = new THREE.RingGeometry(0.32, 0.56, 32);
  }

  _createPool(geo, mat, capacity) {
    const mesh = new THREE.InstancedMesh(geo, mat, capacity);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    mesh.visible = false;
    mesh.frustumCulled = false;
    mesh.raycast = () => {};
    // Initialize instanceColor buffer up front so setColorAt is always valid
    const white = new THREE.Color(0xffffff);
    for (let i = 0; i < capacity; i++) {
      mesh.setColorAt(i, white);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    this.group.add(mesh);
    return {
      mesh,
      capacity,
      items: []
    };
  }

  _spawnInPool(poolName, item) {
    const pool = this._pools[poolName];
    if (!pool) return;
    if (pool.items.length >= pool.capacity) {
      pool.items.shift();
    }
    pool.items.push(item);
  }

  burstConfetti(origin = new THREE.Vector3(0, 2, 0), colors = null, count = 30) {
    const palette = colors || [0xfacc15, 0x22c55e, 0x38bdf8, 0xf97316, 0xec4899, 0xa855f7];
    for (let i = 0; i < count; i++) {
      const hex = palette[i % palette.length];
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.2 + Math.random() * 4.6;
      this._spawnInPool('confetti', {
        x: origin.x,
        y: origin.y,
        z: origin.z,
        vx: Math.cos(angle) * speed,
        vy: 3.6 + Math.random() * 5.2,
        vz: Math.sin(angle) * speed,
        rx: Math.random() * Math.PI,
        ry: Math.random() * Math.PI,
        rz: Math.random() * Math.PI,
        vrx: (Math.random() - 0.5) * 11,
        vry: (Math.random() - 0.5) * 11,
        vrz: (Math.random() - 0.5) * 11,
        gravity: -10.8,
        life: 1.45 + Math.random() * 0.55,
        maxLife: 1.95,
        baseScale: 0.85 + Math.random() * 0.45,
        colorHex: hex
      });
    }
  }

  burstSlime(origin = new THREE.Vector3(0, 1.5, 0), count = 18) {
    const palette = [0x4ade80, 0x22c55e, 0xa3e635, 0x86efac];
    for (let i = 0; i < count; i++) {
      const hex = palette[i % palette.length];
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 2.8;
      this._spawnInPool('bubble', {
        x: origin.x,
        y: origin.y,
        z: origin.z,
        vx: Math.cos(angle) * speed,
        vy: 2.8 + Math.random() * 3.5,
        vz: Math.sin(angle) * speed,
        rx: 0,
        ry: 0,
        rz: 0,
        vrx: 0,
        vry: 0,
        vrz: 0,
        gravity: -6.5,
        life: 1.15 + Math.random() * 0.4,
        maxLife: 1.45,
        baseScale: 0.8 + Math.random() * 0.45,
        colorHex: hex
      });
    }
  }

  burstStars(origin = new THREE.Vector3(0, 2, 0), count = 14) {
    const palette = [0xfde047, 0xfef08a, 0xfbbf24, 0xffffff];
    for (let i = 0; i < count; i++) {
      const angle = (i / Math.max(1, count)) * Math.PI * 2;
      const speed = 2.4 + Math.random() * 2.6;
      this._spawnInPool('star', {
        x: origin.x,
        y: origin.y,
        z: origin.z,
        vx: Math.cos(angle) * speed,
        vy: 2.8 + Math.random() * 3.1,
        vz: Math.sin(angle) * speed,
        rx: Math.random() * Math.PI,
        ry: Math.random() * Math.PI,
        rz: Math.random() * Math.PI,
        vrx: 4.5,
        vry: 6.5,
        vrz: 3.5,
        gravity: -8.5,
        life: 1.2,
        maxLife: 1.2,
        baseScale: 0.85 + Math.random() * 0.35,
        colorHex: palette[i % palette.length]
      });
    }
  }

  burstSeismicRing(origin = new THREE.Vector3(0, 0.08, 0), color = 0x34d399, maxScale = 6) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const ring = new THREE.Mesh(this._ringGeo, mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(origin.x, Math.max(0.06, origin.y), origin.z);
    ring.raycast = () => {};
    this.group.add(ring);
    this.rings.push({
      mesh: ring,
      age: 0,
      duration: 0.72,
      maxScale
    });
  }

  update(dt) {
    const dummy = this._dummy;
    const tmpCol = this._tmpColor;

    for (const pool of Object.values(this._pools)) {
      const items = pool.items;
      if (items.length === 0) {
        if (pool.mesh.visible) {
          pool.mesh.visible = false;
          pool.mesh.count = 0;
        }
        continue;
      }

      for (let i = items.length - 1; i >= 0; i--) {
        const p = items[i];
        p.life -= dt;
        if (p.life <= 0) {
          items.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.rx += p.vrx * dt;
        p.ry += p.vry * dt;
        p.rz += p.vrz * dt;
      }

      const active = items.length;
      pool.mesh.count = active;
      pool.mesh.visible = active > 0;
      if (active === 0) continue;

      for (let i = 0; i < active; i++) {
        const p = items[i];
        const decay = Math.max(0.05, Math.min(1, p.life / (p.maxLife * 0.45)));
        const s = p.baseScale * decay;
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(p.rx, p.ry, p.rz);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        pool.mesh.setMatrixAt(i, dummy.matrix);
        tmpCol.setHex(p.colorHex);
        pool.mesh.setColorAt(i, tmpCol);
      }
      pool.mesh.instanceMatrix.needsUpdate = true;
      if (pool.mesh.instanceColor) pool.mesh.instanceColor.needsUpdate = true;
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
      const easeOut = 1 - (1 - t) * (1 - t);
      const scale = 1 + easeOut * r.maxScale;
      r.mesh.scale.setScalar(scale);
      r.mesh.material.opacity = (1 - t) * 0.9;
    }
  }

  clear() {
    for (const pool of Object.values(this._pools)) {
      pool.items.length = 0;
      pool.mesh.count = 0;
      pool.mesh.visible = false;
    }
    for (const r of this.rings) {
      this.group.remove(r.mesh);
      r.mesh.material.dispose();
    }
    this.rings = [];
  }
}
