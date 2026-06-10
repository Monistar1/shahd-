/* ==========================================================
   LUXURY 3D BACKGROUND ENGINE
   WebGL · Three.js · GPU Accelerated · Mobile Optimized
   ========================================================== */

(function() {
  'use strict';

  const CONFIG = {
    particleCount: { desktop: 120, mobile: 45, low: 20 },
    colors: [0xff006e, 0xff8fab, 0x9d4edd, 0xc8b6ff, 0xffb3c6, 0xe63946],
    cameraZ: 30,
    mouseSensitivity: 0.03,
    floatSpeed: 0.3,
    rotationSpeed: 0.05
  };

  let scene, camera, renderer, particles, geometry, material;
  let mouseX = 0, mouseY = 0, targetX = 0, targetY = 0;
  let animId = null, isActive = true;
  let isMobile = false, isLowPower = false;

  function init() {
    if (typeof THREE === 'undefined') {
      console.warn('Three.js not loaded — 3D background disabled');
      return;
    }
    detectCapabilities();
    const container = document.getElementById('bg3d');
    if (!container) return;

    // Scene
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xfff0f5, 0.015);

    // Camera
    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.z = CONFIG.cameraZ;

    // Renderer
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !isMobile, powerPreference: isLowPower ? 'low-power' : 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none;';
    container.appendChild(renderer.domElement);

    // Create particles
    createParticles();

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const pointLight = new THREE.PointLight(0xff8fab, 1, 100);
    pointLight.position.set(10, 10, 10);
    scene.add(pointLight);

    const pointLight2 = new THREE.PointLight(0x9d4edd, 0.8, 100);
    pointLight2.position.set(-10, -10, 10);
    scene.add(pointLight2);

    // Events
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('touchmove', onTouchMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);

    animate();
  }

  function detectCapabilities() {
    isMobile = window.matchMedia('(max-width: 768px)').matches || 'ontouchstart' in window;
    isLowPower = isMobile && (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
  }

  function createParticles() {
    const count = isLowPower ? CONFIG.particleCount.low : (isMobile ? CONFIG.particleCount.mobile : CONFIG.particleCount.desktop);
    geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const colorPalette = CONFIG.colors.map(c => new THREE.Color(c));

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 60;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 60;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 40;

      const col = colorPalette[Math.floor(Math.random() * colorPalette.length)];
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;

      sizes[i] = Math.random() * 1.5 + 0.3;
      phases[i] = Math.random() * Math.PI * 2;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('phase', new THREE.BufferAttribute(phases, 1));

    // Custom shader for soft glowing particles
    const vertexShader = `
      attribute float size;
      attribute float phase;
      varying vec3 vColor;
      varying float vAlpha;
      uniform float uTime;
      void main() {
        vColor = color;
        vec3 pos = position;
        pos.y += sin(uTime * 0.5 + phase) * 2.0;
        pos.x += cos(uTime * 0.3 + phase) * 1.5;
        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = size * (300.0 / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
        vAlpha = 0.6 + 0.4 * sin(uTime + phase);
      }
    `;

    const fragmentShader = `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float dist = length(gl_PointCoord - vec2(0.5));
        if (dist > 0.5) discard;
        float glow = 1.0 - smoothstep(0.0, 0.5, dist);
        gl_FragColor = vec4(vColor, vAlpha * glow);
      }
    `;

    material = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true
    });

    particles = new THREE.Points(geometry, material);
    scene.add(particles);
  }

  function onResize() {
    if (!camera || !renderer) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  function onMouseMove(e) {
    mouseX = (e.clientX - window.innerWidth / 2) * CONFIG.mouseSensitivity;
    mouseY = (e.clientY - window.innerHeight / 2) * CONFIG.mouseSensitivity;
  }

  function onTouchMove(e) {
    if (e.touches.length === 1) {
      mouseX = (e.touches[0].clientX - window.innerWidth / 2) * CONFIG.mouseSensitivity;
      mouseY = (e.touches[0].clientY - window.innerHeight / 2) * CONFIG.mouseSensitivity;
    }
  }

  function onVisibilityChange() {
    isActive = !document.hidden;
    if (isActive && !animId) animate();
  }

  function animate() {
    if (!isActive) { animId = null; return; }
    animId = requestAnimationFrame(animate);

    const time = performance.now() * 0.001;

    targetX += (mouseX - targetX) * 0.05;
    targetY += (mouseY - targetY) * 0.05;

    camera.position.x += (targetX - camera.position.x) * 0.03;
    camera.position.y += (-targetY - camera.position.y) * 0.03;
    camera.lookAt(scene.position);

    if (material) material.uniforms.uTime.value = time;

    if (particles) {
      particles.rotation.y += CONFIG.rotationSpeed * 0.002;
      particles.rotation.x += CONFIG.rotationSpeed * 0.001;
    }

    renderer.render(scene, camera);
  }

  function destroy() {
    isActive = false;
    if (animId) cancelAnimationFrame(animId);
    window.removeEventListener('resize', onResize);
    if (renderer) {
      renderer.dispose();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    }
    if (geometry) geometry.dispose();
    if (material) material.dispose();
  }

  window.Engine3D = { init, destroy };
})();
