import * as THREE from 'three';

/**
 * Reusable 3D particle & celebration VFX manager.
 * Shared across the hub and every minigame.
 */
export class Effects {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.name = 'EffectsGroup';
    scene.add(this.group);
    this.particles = [];
    this.rings = [];

    this._confettiGeo = new THREE.BoxGeometry(0.16, 0.16, 0.04);
    this._starGeo = new THREE.OctahedronGeometry(0.16, 0);
    this._bubbleGeo = new THREE.SphereGeometry(0.14, 12, 12);
    this._ringGeo = new THREE.RingGeometry(0.35, 0.55, 32);
  }

  burstConfetti(origin = new THREE.Vector3(0, 2, 0), colors = null, count = 30) {
    const palette = colors || [0xfacc15, 0x22c55e, 0x38bdf8, 0xf97316, 0xec4899, 0xa855f7];
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: palette[i % palette.length],
        roughness: 0.35,
        metalness: 0.15,
        emissive: palette[i % palette.length],
        emissiveIntensity: 0.25
      });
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
        life: 1.5 + Math.random() * 0.6,
        maxLife: 2.0,
        scaleDecay: true
      });
    }
  }

  burstSlime(origin = new THREE.Vector3(0, 1.5, 0), count = 20) {
    const palette = [0x4ade80, 0x22c55e, 0xa3e635, 0x86efac];
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: palette[i % palette.length],
        emissive: 0x22c55e,
        emissiveIntensity: 0.6,
        roughness: 0.2
      });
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
        life: 1.2 + Math.random() * 0.4,
        maxLife: 1.5,
        scaleDecay: true
      });
    }
  }

  burstStars(origin = new THREE.Vector3(0, 2, 0), count = 16) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.65,
        metalness: 0.5,
        roughness: 0.2
      });
      const mesh = new THREE.Mesh(this._starGeo, mat);
      mesh.position.copy(origin);
      const angle = (i / count) * Math.PI * 2;
      const speed = 2.5 + Math.random() * 2.5;
      this.group.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(angle) * speed, 2.8 + Math.random() * 3, Math.sin(angle) * speed),
        rotVel: new THREE.Vector3(4, 6, 3),
        gravity: -8.5,
        life: 1.25,
        maxLife: 1.25,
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
      duration: 0.75,
      maxScale
    });
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.group.remove(p.mesh);
        p.mesh.material.dispose();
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
      p.mesh.material.dispose();
    }
    this.particles = [];
    for (const r of this.rings) {
      this.group.remove(r.mesh);
      r.mesh.material.dispose();
    }
    this.rings = [];
  }
}
