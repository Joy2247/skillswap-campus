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
    renderer.toneMappingExposure = 1.42;
    renderer.domElement.className = 'chrome-star-canvas';

    // Pure LiquidMetal Silver studio PMREM environment (neutral charcoal-obsidian darks + crisp white/silver highlights)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#090a0d');

    const skyGeo = new THREE.SphereGeometry(18, 24, 16);
    const skyMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#272b33'),
      side: THREE.BackSide,
    });
    envScene.add(new THREE.Mesh(skyGeo, skyMat));

    const addStrip = (colorHex, intensity, w, h, pos) => {
      const g = new THREE.PlaneGeometry(w, h);
      const m = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorHex).multiplyScalar(intensity),
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(g, m);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.lookAt(0, 0, 0);
      envScene.add(mesh);
      return [g, m];
    };

    const tempResources = [
      [skyGeo, skyMat],
      addStrip('#ffffff', 6.0, 12, 5.2, [-4.5, 5.4, 5.5]),
      addStrip('#f1f5f9', 5.2, 13, 6.2, [6.2, 1.8, 5.2]),
      addStrip('#fef3c7', 2.4, 5.5, 2.2, [3.0, 5.6, 3.8]),
      addStrip('#e2e8f0', 4.6, 12, 5.2, [-6.0, -2.4, 4.4]),
      addStrip('#050507', 1.0, 16, 8, [0, -6.4, 2.0]),
      addStrip('#ffffff', 4.8, 10, 4.4, [4.6, -3.4, 5.4]),
    ];

    envRT = pmrem.fromScene(envScene, 0.025);
    scene.environment = envRT.texture;
    pmrem.dispose();
    for (const [g, m] of tempResources) {
      g.dispose();
      m.dispose();
    }

    const shape = new THREE.Shape();
    const r = 1.48;
    const tip = 0.018;
    const ctrl = 0.2;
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
      depth: 0.16,
      bevelEnabled: true,
      bevelSegments: 24,
      steps: 2,
      bevelSize: 0.11,
      bevelThickness: 0.26,
      curveSegments: 52,
    });
    geometry.center();

    const liquidUniforms = { uLiquidTime: { value: 0 } };
    material = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#aeb6c2'),
      metalness: 1.0,
      roughness: 0.055,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      iridescence: 1.0,
      iridescenceIOR: 1.48,
      iridescenceThicknessRange: [210, 660],
      envMapIntensity: 2.3,
    });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uLiquidTime = liquidUniforms.uLiquidTime;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vLiquidPos;
varying vec3 vLiquidObjNormal;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
vLiquidPos = position;
vLiquidObjNormal = normal;`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
uniform float uLiquidTime;
varying vec3 vLiquidPos;
varying vec3 vLiquidObjNormal;`
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
float lw1 = sin(vLiquidPos.x * 4.4 + uLiquidTime * 1.45 + cos(vLiquidPos.y * 3.8 - uLiquidTime * 0.95));
float lw2 = cos(vLiquidPos.y * 5.0 - uLiquidTime * 1.2 + sin(vLiquidPos.x * 3.2 + uLiquidTime * 0.85));
normal = normalize(normal + vec3(lw1 * 0.055, lw2 * 0.055, 0.0));`
        )
        .replace(
          '#include <dithering_fragment>',
          `float chromeWave = sin(vLiquidPos.x * 3.6 - vLiquidPos.y * 4.2 + uLiquidTime * 1.15 + vLiquidObjNormal.x * 2.4);
float dispRim = pow(1.0 - abs(normalize(vNormal).z), 1.65);
vec3 dispSpectrum = vec3(
  0.5 + 0.5 * sin(chromeWave * 2.8 + 0.9),
  0.5 + 0.5 * sin(chromeWave * 2.8 + 2.3),
  0.5 + 0.5 * sin(chromeWave * 2.8 + 4.1)
);
gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.72 + dispSpectrum * 0.58, dispRim * 0.56);
#include <dithering_fragment>`
        );
    };

    const starMesh = new THREE.Mesh(geometry, material);
    starMesh.rotation.set(0.18, -0.34, 0.04);
    scene.add(starMesh);

    const keyLight = new THREE.DirectionalLight('#ffffff', 3.4);
    keyLight.position.set(-4, 5, 6);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#f8fafc', 2.6);
    fillLight.position.set(5, 2, 5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#fef3c7', 1.5);
    rimLight.position.set(3.5, 4.5, 2.5);
    scene.add(rimLight);

    const coolRim = new THREE.DirectionalLight('#cbd5e1', 2.2);
    coolRim.position.set(-3, -5, 3);
    scene.add(coolRim);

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
        liquidUniforms.uLiquidTime.value = t;
        starMesh.rotation.x += (targetRx + Math.sin(t * 0.85) * 0.14 - starMesh.rotation.x) * 0.06;
        starMesh.rotation.y += (targetRy + t * 0.55 + Math.cos(t * 0.7) * 0.08 - starMesh.rotation.y) * 0.06;
        starMesh.rotation.z = Math.sin(t * 0.5) * 0.06;
        starMesh.position.y = Math.sin(t * 1.1) * 0.06;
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
