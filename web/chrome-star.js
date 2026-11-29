import * as THREE from 'three';

/**
 * Mounts the real-time Three.js sculpted metallic 4-point star (`✦`) for the Spatial Finale
 * using SkillSwap's glacier-cobalt-plum palette (#d1e3dd / #5762d5 / #32292f).
 * Falls back silently to the SVG star already inside `container` if WebGL is unavailable.
 */
export function mountChromeStar3D(container, { reducedMotion = false } = {}) {
  if (!container) return null;

  let renderer = null;
  let envRT = null;
  let geometry = null;
  let material = null;
  let frameId = 0;
  let visible = true;

  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) return null;

    const width = Math.max(container.clientWidth || 320, 160);
    const height = Math.max(container.clientHeight || 320, 160);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 0, 7.5);

    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.32;
    renderer.domElement.className = 'chrome-star-canvas';

    // High-contrast studio PMREM environment tinted in Stellar Indigo/Glacier (#111114 / #4F39F6 / #D1E3DD)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#111114');

    const skyGeo = new THREE.SphereGeometry(18, 24, 16);
    const skyMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#6e7dab'),
      side: THREE.BackSide,
    });
    envScene.add(new THREE.Mesh(skyGeo, skyMat));

    const p1Geo = new THREE.PlaneGeometry(14, 6);
    const p1Mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#d1e3dd').multiplyScalar(4.8),
      side: THREE.DoubleSide,
    });
    const p1 = new THREE.Mesh(p1Geo, p1Mat);
    p1.position.set(-5, 5, 5);
    p1.lookAt(0, 0, 0);
    envScene.add(p1);

    const p2Geo = new THREE.PlaneGeometry(12, 8);
    const p2Mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffffff').multiplyScalar(3.4),
      side: THREE.DoubleSide,
    });
    const p2 = new THREE.Mesh(p2Geo, p2Mat);
    p2.position.set(6, -1, 5);
    p2.lookAt(0, 0, 0);
    envScene.add(p2);

    const darkGeo = new THREE.PlaneGeometry(14, 8);
    const darkMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#14141c'),
      side: THREE.DoubleSide,
    });
    const darkStrip = new THREE.Mesh(darkGeo, darkMat);
    darkStrip.position.set(0, -6, 1);
    darkStrip.lookAt(0, 0, 0);
    envScene.add(darkStrip);

    envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();
    skyGeo.dispose();
    skyMat.dispose();
    p1Geo.dispose();
    p1Mat.dispose();
    p2Geo.dispose();
    p2Mat.dispose();
    darkGeo.dispose();
    darkMat.dispose();

    const shape = new THREE.Shape();
    const r = 1.42;
    const tip = 0.018;
    const ctrl = 0.21;
    shape.moveTo(-tip, r);
    shape.quadraticCurveTo(0, r + tip * 1.1, tip, r);
    shape.bezierCurveTo(ctrl, ctrl * 1.5, ctrl * 1.5, ctrl, r, tip);
    shape.quadraticCurveTo(r + tip * 1.1, 0, r, -tip);
    shape.bezierCurveTo(ctrl * 1.5, -ctrl, ctrl, -ctrl * 1.5, tip, -r);
    shape.quadraticCurveTo(0, -(r + tip * 1.1), -tip, -r);
    shape.bezierCurveTo(-ctrl, -ctrl * 1.5, -ctrl * 1.5, -ctrl, -r, -tip);
    shape.quadraticCurveTo(-(r + tip * 1.1), 0, -r, tip);
    shape.bezierCurveTo(-ctrl * 1.5, ctrl, -ctrl, ctrl * 1.5, -tip, r);

    geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelSegments: 20,
      steps: 2,
      bevelSize: 0.09,
      bevelThickness: 0.22,
      curveSegments: 48,
    });
    geometry.center();

    material = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#d1e3dd'),
      metalness: 0.92,
      roughness: 0.14,
      envMapIntensity: 1.9,
    });

    const starMesh = new THREE.Mesh(geometry, material);
    starMesh.rotation.set(0.16, -0.32, 0.05);
    scene.add(starMesh);

    const keyLight = new THREE.DirectionalLight('#ffffff', 2.8);
    keyLight.position.set(-4, 5, 6);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#d1e3dd', 2.1);
    fillLight.position.set(5, 2, 5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#4f39f6', 2.8);
    rimLight.position.set(3, -5, 2);
    scene.add(rimLight);

    container.classList.add('has-chrome-webgl');
    container.prepend(renderer.domElement);

    let targetRx = 0.16;
    let targetRy = -0.32;
    const onPointerMove = (e) => {
      if (reducedMotion) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      targetRy = -0.32 + nx * 0.34;
      targetRx = 0.16 + ny * 0.22;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (!renderer || !container) return;
            const w = Math.max(container.clientWidth, 120);
            const h = Math.max(container.clientHeight, 120);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
          })
        : null;
    resizeObserver?.observe(container);

    const intersectionObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              visible = Boolean(entries[0]?.isIntersecting);
              if (visible && !reducedMotion && !frameId) {
                frameId = requestAnimationFrame(renderLoop);
              }
            },
            { threshold: 0.01 }
          )
        : null;
    intersectionObserver?.observe(container);

    const clock = new THREE.Clock();
    function renderLoop() {
      frameId = 0;
      if (!renderer) return;
      if (visible && !reducedMotion) {
        const t = clock.getElapsedTime();
        starMesh.rotation.x += (targetRx + Math.sin(t * 0.9) * 0.05 - starMesh.rotation.x) * 0.06;
        starMesh.rotation.y += (targetRy + Math.cos(t * 0.7) * 0.07 - starMesh.rotation.y) * 0.06;
        starMesh.position.y = Math.sin(t * 1.1) * 0.05;
      }
      renderer.render(scene, camera);
      if (visible && !reducedMotion) {
        frameId = requestAnimationFrame(renderLoop);
      }
    }

    renderLoop();

    return {
      destroy() {
        if (frameId) cancelAnimationFrame(frameId);
        window.removeEventListener('pointermove', onPointerMove);
        resizeObserver?.disconnect();
        intersectionObserver?.disconnect();
        geometry?.dispose();
        material?.dispose();
        envRT?.dispose();
        if (renderer) {
          renderer.dispose();
          renderer.domElement.remove();
        }
        container.classList.remove('has-chrome-webgl');
      },
    };
  } catch {
    geometry?.dispose();
    material?.dispose();
    envRT?.dispose();
    renderer?.dispose();
    return null;
  }
}
