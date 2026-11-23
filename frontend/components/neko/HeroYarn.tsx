'use client';

import {useEffect, useRef} from 'react';

/**
 * 3D placeholder for the hero: a ball of orange yarn that slowly turns and
 * leans toward the pointer. Swap for the final 3D scene (Spline / custom model) later.
 */
export function HeroYarn({className}: {className?: string}) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import('three');
      if (disposed) return;

      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      host.appendChild(renderer.domElement);
      renderer.domElement.setAttribute('aria-hidden', 'true');

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
      camera.position.set(0, 0.2, 6.2);

      scene.add(new THREE.HemisphereLight(0xfff4e6, 0x8a5a3c, 1.6));
      const sun = new THREE.DirectionalLight(0xffffff, 1.8);
      sun.position.set(3, 4, 5);
      scene.add(sun);

      // deterministic randomness so the ball looks the same every load
      let seed = 7;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      const yarn = new THREE.Group();
      const yarnColor = new THREE.Color('#f08a3c');
      const darker = new THREE.Color('#c4501a');

      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.96, 48, 48),
        new THREE.MeshStandardMaterial({color: darker, roughness: 0.95})
      );
      yarn.add(core);

      const strandMat = new THREE.MeshStandardMaterial({color: yarnColor, roughness: 0.85});
      const ringGeo = new THREE.TorusGeometry(1, 0.045, 10, 120);
      for (let i = 0; i < 34; i++) {
        const ring = new THREE.Mesh(ringGeo, strandMat);
        ring.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
        const s = 0.97 + rand() * 0.06;
        ring.scale.setScalar(s);
        yarn.add(ring);
      }

      // loose strand trailing off the ball
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.55, -0.8, 0.3),
        new THREE.Vector3(1.0, -1.35, 0.6),
        new THREE.Vector3(1.7, -1.25, 0.4),
        new THREE.Vector3(2.2, -1.6, 0.1),
        new THREE.Vector3(2.9, -1.45, -0.2)
      ]);
      const tail = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.04, 8, false), strandMat);
      scene.add(tail);

      scene.add(yarn);

      const resize = () => {
        const {width, height} = host.getBoundingClientRect();
        renderer.setSize(width, height, false);
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        camera.aspect = width / Math.max(height, 1);
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(host);

      const pointer = {x: 0, y: 0};
      const onMove = (e: PointerEvent) => {
        pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
      };
      window.addEventListener('pointermove', onMove);

      let frame = 0;
      const tick = () => {
        yarn.rotation.y += 0.004;
        yarn.rotation.x += (pointer.y * 0.35 - yarn.rotation.x) * 0.05;
        yarn.rotation.z += (-pointer.x * 0.25 - yarn.rotation.z) * 0.05;
        renderer.render(scene, camera);
        frame = requestAnimationFrame(tick);
      };
      if (reduceMotion) renderer.render(scene, camera);
      else tick();

      cleanup = () => {
        cancelAnimationFrame(frame);
        ro.disconnect();
        window.removeEventListener('pointermove', onMove);
        ringGeo.dispose();
        strandMat.dispose();
        core.geometry.dispose();
        (core.material as THREE.Material).dispose();
        tail.geometry.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return <div ref={hostRef} className={className} />;
}
