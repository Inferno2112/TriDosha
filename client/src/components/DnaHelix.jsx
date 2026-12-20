import { useRef, useEffect } from 'react';
import * as THREE from 'three';
export default function DnaHelix() {
  const mountRef = useRef(null);

  useEffect(() => {
    const mountNode = mountRef.current;
    if (!mountNode) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      45,
      mountNode.clientWidth / mountNode.clientHeight,
      0.1,
      100,
    );
    camera.position.z = 12;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mountNode.clientWidth, mountNode.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mountNode.appendChild(renderer.domElement);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xa7f3d0, 1.2);
    scene.add(hemiLight);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.3);
    keyLight.position.set(3, 5, 6);
    scene.add(keyLight);

    const dnaGroup = new THREE.Group();
    scene.add(dnaGroup);

    const pointsA = [];
    const pointsB = [];
    const rungs = 26;
    const radius = 2.2;
    const height = 8;
    const step = height / (rungs - 1);

    for (let i = 0; i < rungs; i += 1) {
      const t = i * 0.55;
      const y = i * step - height / 2;
      pointsA.push(new THREE.Vector3(Math.cos(t) * radius, y, Math.sin(t) * radius));
      pointsB.push(
        new THREE.Vector3(Math.cos(t + Math.PI) * radius, y, Math.sin(t + Math.PI) * radius),
      );
    }

    const strandCurveA = new THREE.CatmullRomCurve3(pointsA);
    const strandCurveB = new THREE.CatmullRomCurve3(pointsB);

    const strandMaterialA = new THREE.MeshPhysicalMaterial({
      color: 0x16a34a,
      roughness: 0.25,
      metalness: 0.1,
      clearcoat: 0.7,
    });
    const strandMaterialB = new THREE.MeshPhysicalMaterial({
      color: 0x65a30d,
      roughness: 0.25,
      metalness: 0.1,
      clearcoat: 0.7,
    });

    const strandA = new THREE.Mesh(
      new THREE.TubeGeometry(strandCurveA, 140, 0.12, 14, false),
      strandMaterialA,
    );
    const strandB = new THREE.Mesh(
      new THREE.TubeGeometry(strandCurveB, 140, 0.12, 14, false),
      strandMaterialB,
    );
    dnaGroup.add(strandA, strandB);

    const rungGeometry = new THREE.CapsuleGeometry(0.06, 1.8, 4, 10);
    const rungMaterial = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.2,
      metalness: 0.05,
    });

    for (let i = 0; i < rungs; i += 1) {
      const rung = new THREE.Mesh(rungGeometry, rungMaterial);
      const start = pointsA[i];
      const end = pointsB[i];
      const middle = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
      rung.position.copy(middle);
      rung.lookAt(end);
      rung.rotateZ(Math.PI / 2);
      dnaGroup.add(rung);
    }

    const pointer = { x: 0, y: 0 };
    const onPointerMove = (event) => {
      const rect = mountNode.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    const onPointerLeave = () => {
      pointer.x = 0;
      pointer.y = 0;
    };
    mountNode.addEventListener('pointermove', onPointerMove);
    mountNode.addEventListener('pointerleave', onPointerLeave);

    const onResize = () => {
      if (!mountNode) return;
      camera.aspect = mountNode.clientWidth / mountNode.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mountNode.clientWidth, mountNode.clientHeight);
    };
    window.addEventListener('resize', onResize);

    let animationId = 0;
    const animate = () => {
      dnaGroup.rotation.y += 0.01;
      dnaGroup.rotation.x += (pointer.y * 0.35 - dnaGroup.rotation.x) * 0.06;
      dnaGroup.rotation.z += (pointer.x * 0.35 - dnaGroup.rotation.z) * 0.06;
      dnaGroup.position.x += (pointer.x * 0.6 - dnaGroup.position.x) * 0.08;
      dnaGroup.position.y += (-pointer.y * 0.6 - dnaGroup.position.y) * 0.08;
      renderer.render(scene, camera);
      animationId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(animationId);
      mountNode.removeEventListener('pointermove', onPointerMove);
      mountNode.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', onResize);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach((mat) => mat.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
      if (mountNode.contains(renderer.domElement)) mountNode.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div className="relative h-full w-full rounded-[40%] border border-white/30 bg-gradient-to-br from-emerald-200/60 via-emerald-100/70 to-lime-100/70 p-3 shadow-[0_40px_120px_-30px_rgba(16,185,129,0.55)] backdrop-blur-sm">
      <div className="pointer-events-none absolute inset-0 rounded-[40%] bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.28),transparent_65%)]" />
      <div ref={mountRef} className="relative h-full w-full overflow-hidden rounded-[36%]" />
    </div>
  );
}
