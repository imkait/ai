(() => {
  'use strict';

  const stage = document.querySelector('#stage');
  const canvas = document.querySelector('#space');
  const markers = document.querySelector('#markers');
  const motion = document.querySelector('#motion');
  const reset = document.querySelector('#reset');
  const courses = Array.from(document.querySelectorAll('.course'));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let renderer;
  let frame = 0;

  function showFallback() {
    cancelAnimationFrame(frame);
    stage.classList.remove('ready');
    stage.classList.add('fallback');
    markers.replaceChildren();
    canvas.hidden = true;
  }

  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    initialize();
  } catch (error) {
    console.warn('太空站切換為靜態檢視', error);
    showFallback();
  }

  function initialize() {
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-10, 10, 8, -8, .1, 100);
    const station = window.createStation();
    scene.add(station.root);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;

    scene.add(new THREE.HemisphereLight(0xe2efff, 0x536b91, 1.1));
    const sun = new THREE.DirectionalLight(0xffe3ba, 3.35);
    sun.position.set(8, 12, 6);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8, near: 1, far: 30 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = .022;
    station.root.traverse(mesh => {
      if (mesh.isMesh && !mesh.material.transparent) mesh.castShadow = mesh.receiveShadow = true;
    });
    const rim = new THREE.DirectionalLight(0x80bbff, 2.5);
    rim.position.set(-6, 4, -8);
    scene.add(sun, rim);

    const ray = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const point = new THREE.Vector3();
    const origin = new THREE.Vector3();
    const bounds = new THREE.Box3().setFromObject(station.root);
    const anchors = station.modules.map(group => new THREE.Box3().setFromObject(group).getCenter(new THREE.Vector3()));
    const buttons = courses.map((course, i) => {
      const link = document.createElement('a');
      link.className = 'marker';
      link.textContent = String(i + 1).padStart(2, '0');
      link.href = course.href;
      link.setAttribute('aria-label', course.querySelector('.course-name').textContent.trim());
      link.tabIndex = -1; // The course menu provides the same destinations to keyboard users.
      markers.append(link);
      return link;
    });
    let selected = -1;
    let paused = reduced.matches;
    let yaw = 0;
    let pitch = Math.atan2(10, 15);
    let width = 1;
    let height = 1;
    let visible = true;
    let last = 0;
    let drag = null;
    let entry = null;

    function select(index) {
      if (entry || index === selected) return;
      selected = index;
      station.setActive(index);
      courses.forEach((course, i) => {
        course.classList.toggle('active', i === index);
        buttons[i].classList.toggle('active', i === index);
      });
      requestFrame();
    }

    function positionCamera(distance = 27) {
      camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(distance).add(origin);
      camera.lookAt(origin);
      camera.updateMatrixWorld();
    }

    function enterCourse(index) {
      if (entry) return;
      const href = courses[index].href;
      if (canvas.hidden || reduced.matches) {
        location.assign(href);
        return;
      }
      select(index);
      const group = station.modules[index];
      // Measure the silhouette in the cabin's own front view.
      const frontBounds = new THREE.Box3();
      const inverse = group.matrixWorld.clone().invert();
      group.traverse(mesh => {
        if (!mesh.isMesh) return;
        if (!mesh.boundingBox) mesh.computeBoundingBox();
        const local = inverse.clone().multiply(mesh.matrixWorld);
        frontBounds.union(mesh.boundingBox.clone().applyMatrix4(local));
      });
      const turn = group.rotation.y - yaw;
      entry = {
        href, start: performance.now(), yaw, pitch,
        turn: Math.atan2(Math.sin(turn), Math.cos(turn)),
        center: group.localToWorld(frontBounds.getCenter(new THREE.Vector3())),
        size: frontBounds.getSize(new THREE.Vector3())
      };
      drag = null;
      stage.classList.add('entering');
      resize();
    }

    function resize() {
      width = Math.max(1, stage.clientWidth);
      height = Math.max(1, stage.clientHeight);
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, width < 700 ? 1.5 : 1.75));
      renderer.setSize(width, height, false);
      const aspect = width / height;
      const horizontalSpan = Math.max(bounds.max.x, -bounds.min.x) * 2.18;
      const verticalSpan = Math.max(9.7, bounds.max.y - bounds.min.y + (bounds.max.z - bounds.min.z) * .56);
      const half = Math.max(verticalSpan / 2, horizontalSpan / (2 * aspect));
      Object.assign(camera, { left: -half * aspect, right: half * aspect, top: half, bottom: -half });
      camera.updateProjectionMatrix();
      requestFrame();
    }

    function render(time) {
      frame = 0;
      if (document.hidden || !visible || canvas.hidden) return;
      const delta = Math.min((time - last) / 1000, .06);
      last = time;
      if (!paused) station.ring.rotation.y += delta * .045;
      if (entry) {
        const elapsed = time - entry.start;
        const turn = THREE.MathUtils.smoothstep(elapsed, 0, 820);
        const approach = THREE.MathUtils.smoothstep(elapsed, 680, 1580);
        yaw = entry.yaw + entry.turn * turn;
        pitch = entry.pitch * (1 - turn);
        origin.copy(entry.center).multiplyScalar(turn);
        const zoom = .96 * Math.min(2 * camera.right / entry.size.x, 2 * camera.top / entry.size.y);
        camera.zoom = Math.pow(zoom, approach);
        camera.updateProjectionMatrix();
        positionCamera(27 - 24 * approach);
        renderer.render(scene, camera);
        if (elapsed >= 1780) location.assign(entry.href);
        else requestFrame();
        return;
      }
      positionCamera();
      renderer.render(scene, camera);
      anchors.forEach((anchor, i) => {
        point.copy(anchor);
        point.y += 1.15;
        point.project(camera);
        buttons[i].style.left = ((point.x + 1) * 50) + '%';
        buttons[i].style.top = ((1 - point.y) * 50) + '%';
      });
      if (!paused) requestFrame();
    }

    function requestFrame() {
      if (!frame && visible && !document.hidden && !canvas.hidden) frame = requestAnimationFrame(render);
    }

    function hit(event) {
      const rect = canvas.getBoundingClientRect();
      pointer.set((event.clientX - rect.left) / width * 2 - 1, 1 - (event.clientY - rect.top) / height * 2);
      ray.setFromCamera(pointer, camera);
      const [first] = ray.intersectObjects(station.modules, true);
      if (!first) return -1;
      let object = first.object;
      while (object && !station.modules.includes(object)) object = object.parent;
      return station.modules.indexOf(object);
    }

    function syncMotion() {
      const text = paused ? '播放動態' : '暫停動態';
      motion.textContent = text;
      motion.setAttribute('aria-label', text);
      requestFrame();
    }
    motion.addEventListener('click', () => { paused = !paused; syncMotion(); });
    reduced.addEventListener('change', () => { paused = reduced.matches; syncMotion(); });
    reset.addEventListener('click', () => {
      yaw = 0;
      pitch = Math.atan2(10, 15);
      requestFrame();
    });
    for (const [i, course] of courses.entries()) {
      for (const link of [course, buttons[i]]) {
        link.addEventListener('pointerenter', () => select(i));
        link.addEventListener('focus', () => select(i));
        link.addEventListener('click', event => {
          if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || canvas.hidden) return;
          event.preventDefault();
          enterCourse(i);
        });
      }
    }
    canvas.addEventListener('pointerdown', event => {
      if (entry || !event.isPrimary || event.button !== 0) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw, pitch, moved: false };
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', event => {
      if (drag && drag.id === event.pointerId) {
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        if (Math.hypot(dx, dy) > 5) drag.moved = true;
        if (drag.moved) {
          yaw = drag.yaw - dx * .005;
          pitch = THREE.MathUtils.clamp(drag.pitch + dy * .004, .18, 1.18);
          canvas.style.cursor = 'grabbing';
          requestFrame();
        }
      } else if (event.pointerType === 'mouse') {
        const i = hit(event);
        canvas.style.cursor = i < 0 ? 'grab' : 'pointer';
        if (i >= 0) select(i);
      }
    });
    canvas.addEventListener('pointerup', event => {
      if (!drag || drag.id !== event.pointerId) return;
      const i = drag.moved ? -1 : hit(event);
      drag = null;
      canvas.style.cursor = 'grab';
      if (i >= 0) enterCourse(i);
    });
    canvas.addEventListener('lostpointercapture', () => { drag = null; });
    canvas.addEventListener('webglcontextlost', () => {
      showFallback();
      if (entry) location.assign(entry.href);
    });
    window.addEventListener('pageshow', event => {
      if (!event.persisted || !entry) return;
      yaw = entry.yaw;
      pitch = entry.pitch;
      entry = null;
      origin.set(0, 0, 0);
      camera.zoom = 1;
      stage.classList.remove('entering');
      resize();
    });
    document.addEventListener('visibilitychange', requestFrame);
    new ResizeObserver(resize).observe(stage);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; requestFrame(); }).observe(stage);
    resize();
    select(2);
    syncMotion();
    stage.classList.add('ready');
  }
})();
