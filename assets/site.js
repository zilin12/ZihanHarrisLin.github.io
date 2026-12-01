/* Theme toggle and pointer-reactive background adapted from Guanlin Huang's site. */
(function () {
  var root = document.documentElement;
  var key = "zihan-site-theme";
  var systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  var btn = document.querySelector(".theme-toggle");
  var chosenTheme = null;

  try { chosenTheme = localStorage.getItem(key); } catch (error) {}
  if (chosenTheme !== "light" && chosenTheme !== "dark") chosenTheme = null;

  function updateTheme() {
    var theme = chosenTheme || (systemTheme.matches ? "dark" : "light");
    root.setAttribute("data-theme", theme);
    if (btn) btn.setAttribute("aria-pressed", String(theme === "dark"));
    root.dispatchEvent(new Event("themechange"));
  }

  if (btn) {
    btn.addEventListener("click", function () {
      chosenTheme = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      try { localStorage.setItem(key, chosenTheme); } catch (error) {}
      updateTheme();
    });
    btn.hidden = false;
  }
  systemTheme.addEventListener("change", updateTheme);
  updateTheme();
})();

(function () {
  var root = document.documentElement;
  var canvas = document.getElementById("bg-canvas");
  var ctx = canvas && canvas.getContext("2d");
  if (!ctx) return;

  var motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var W = 0, H = 0, DPR = 1;
  var nodes = [];
  var lastScrollY = 0;
  var colA, colB, glow;
  // Pointer position (target) and an eased copy used for drawing.
  var mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999, active: false };
  // Parallax: the whole field drifts gently opposite to the cursor.
  var par = { x: 0, y: 0, tx: 0, ty: 0 };
  var LINK = 140, REACH = 180;
  var preview = new URLSearchParams(window.location.search).get("particles");
  var effect;
  if (preview === "lidar") effect = makeLidar();
  if (preview === "flow") effect = makeFlow();
  if (!effect && preview && typeof createPortfolioParticleEffect === "function") {
    effect = createPortfolioParticleEffect(preview, ctx, mouse);
  }

  function readColors() {
    var cs = getComputedStyle(root);
    colA = cs.getPropertyValue("--particle").trim();
    colB = cs.getPropertyValue("--particle-alt").trim();
    glow = cs.getPropertyValue("--glow").trim();
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (effect) {
      effect.resize(W, H);
    } else {
      var target = Math.round(Math.min(110, Math.max(35, (W * H) / 14000)));
      while (nodes.length < target) nodes.push(makeNode());
      nodes.length = target;
      LINK = W < 640 ? 105 : 140;
    }
    if (frame === null) draw(0);
  }

  function makeNode() {
    var depth = 0.35 + Math.random() * 0.65; // nearer nodes are larger, faster, move more with parallax
    return {
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.25 * depth, vy: (Math.random() - 0.5) * 0.25 * depth,
      ox: 0, oy: 0, // push offset from the cursor, eased back to zero
      d: depth, r: 0.8 + depth * 1.6, alt: Math.random() < 0.25
    };
  }

  function step() {
    var scrollY = Math.max(0, window.scrollY);
    var scrollOffset = lastScrollY - scrollY;
    lastScrollY = scrollY;
    mouse.x += (mouse.tx - mouse.x) * 0.18;
    mouse.y += (mouse.ty - mouse.y) * 0.18;
    par.x += (par.tx - par.x) * 0.05;
    par.y += (par.ty - par.y) * 0.05;

    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      n.x += n.vx;
      n.y += n.vy + scrollOffset * (0.28 + 0.45 * n.d);
      if (n.x < -20) n.x = W + 20; else if (n.x > W + 20) n.x = -20;
      if (n.y < -20 || n.y > H + 20) {
        // Preserve travel past the edge, but introduce a new point and its connections.
        var span = H + 40;
        var wrappedY = ((n.y + 20) % span + span) % span - 20;
        n = makeNode();
        n.y = wrappedY;
        nodes[i] = n;
      }

      if (mouse.active) {
        var px = n.x + par.x * n.d, py = n.y + par.y * n.d;
        var dx = px - mouse.x, dy = py - mouse.y, dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < REACH && dist > 0.1) {
          var f = (1 - dist / REACH); f *= f * 28 * n.d;
          n.ox += ((dx / dist) * f - n.ox) * 0.12;
          n.oy += ((dy / dist) * f - n.oy) * 0.12;
          continue;
        }
      }
      n.ox *= 0.94; n.oy *= 0.94;
    }
  }

  function drawNetwork() {
    if (mouse.active) {
      var g = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 260);
      g.addColorStop(0, glow);
      g.addColorStop(1, glow.replace(/,\s*[\d.]+\s*\)$/, ",0)"));
      ctx.fillStyle = g;
      ctx.fillRect(mouse.x - 260, mouse.y - 260, 520, 520);
    }

    var pts = [];
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      pts.push({ x: n.x + par.x * n.d + n.ox, y: n.y + par.y * n.d + n.oy, n: n });
    }

    ctx.lineWidth = 1;
    for (var a = 0; a < pts.length; a++) {
      for (var b = a + 1; b < pts.length; b++) {
        var dx = pts[a].x - pts[b].x, dy = pts[a].y - pts[b].y;
        var d2 = dx * dx + dy * dy;
        if (d2 < LINK * LINK) {
          var o = (1 - Math.sqrt(d2) / LINK) * 0.28;
          ctx.strokeStyle = "rgba(" + colA + "," + o.toFixed(3) + ")";
          ctx.beginPath(); ctx.moveTo(pts[a].x, pts[a].y); ctx.lineTo(pts[b].x, pts[b].y); ctx.stroke();
        }
      }
      if (mouse.active) {
        var mx = pts[a].x - mouse.x, my = pts[a].y - mouse.y, md = Math.sqrt(mx * mx + my * my);
        if (md < REACH * 1.1) {
          var mo = (1 - md / (REACH * 1.1)) * 0.5;
          ctx.strokeStyle = "rgba(" + colB + "," + mo.toFixed(3) + ")";
          ctx.beginPath(); ctx.moveTo(pts[a].x, pts[a].y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
      }
    }

    for (var k = 0; k < pts.length; k++) {
      var p = pts[k];
      ctx.fillStyle = "rgba(" + (p.n.alt ? colB : colA) + "," + (0.35 + p.n.d * 0.45).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(p.x, p.y, p.n.r, 0, Math.PI * 2); ctx.fill();
    }
  }

  // A rotating sensor sweep reveals fixed returns. Pressing sends a short range pulse.
  function makeLidar() {
    var tau = 2 * Math.PI;
    var angle = -2.25;
    var sensor = { x: 0, y: 0, radius: 0 };
    var returns = [];
    var pulse;

    function resize() {
      sensor = { x: W * 0.84, y: H * 0.67, radius: Math.min(W * 0.7, H * 0.58, 480) };
      var count = W < 640 ? 74 : 136;
      returns = Array.from({ length: count }, function (_, i) {
        return {
          bearing: (i * 2.39996) % tau,
          distance: sensor.radius * (0.12 + 0.88 * Math.sqrt((i + 1) / count)),
          size: i % 7 === 0 ? 2.4 : 1.25
        };
      });
      pulse = null;
    }

    function draw(seconds) {
      angle = (angle + seconds * 0.56 + tau) % tau;
      ctx.lineWidth = 1;
      for (var range = 1; range <= 4; range++) {
        ctx.strokeStyle = rgba(colA, range % 2 ? 0.10 : 0.16);
        ctx.beginPath();
        ctx.arc(sensor.x, sensor.y, sensor.radius * range / 4, 0, tau);
        ctx.stroke();
      }

      // Narrow sectors fade behind the beam to suggest persistence on a sensor display.
      for (var slice = 0; slice < 12; slice++) {
        var edge = angle - slice * 0.055;
        ctx.fillStyle = rgba(colA, 0.11 * (1 - slice / 12));
        ctx.beginPath();
        ctx.moveTo(sensor.x, sensor.y);
        ctx.arc(sensor.x, sensor.y, sensor.radius, edge - 0.056, edge);
        ctx.closePath();
        ctx.fill();
      }
      dot(sensor.x, sensor.y, 3, rgba(colA, 0.48));

      returns.forEach(function (hit) {
        var x = sensor.x + Math.cos(hit.bearing) * hit.distance;
        var y = sensor.y + Math.sin(hit.bearing) * hit.distance;
        var age = (angle - hit.bearing + tau) % tau;
        var scan = Math.max(0, 1 - age / 1.35);
        var near = mouse.active ? Math.max(0, 1 - Math.hypot(mouse.tx - x, mouse.ty - y) / 128) : 0;
        dot(x, y, hit.size, rgba(scan > 0.15 ? colA : colB, 0.19 + 0.48 * Math.max(scan, near)));
      });

      if (pulse) {
        pulse.age += seconds;
        if (pulse.age >= 1 || motion.matches) {
          pulse = null;
          return;
        }
        ctx.strokeStyle = rgba(colA, 0.4 * (1 - pulse.age));
        ctx.beginPath();
        ctx.arc(pulse.x, pulse.y, 5 + 175 * pulse.age, 0, tau);
        ctx.stroke();
      }
    }

    return {
      resize: resize,
      draw: draw,
      press: function (event) { pulse = { x: event.clientX, y: event.clientY, age: 0 }; }
    };
  }

  // Short particle trails follow a continuous vector field and curve around the pointer.
  function makeFlow() {
    var tracers = [];
    var time = 0;
    var margin = 68;

    function resize() {
      var count = Math.round(Math.min(110, Math.max(38, W * H / 11500)));
      tracers = Array.from({ length: count }, function (_, i) {
        return {
          x: ((i * 0.618034) % 1) * W,
          y: ((i * 0.754878) % 1) * H,
          speed: 20 + 5 * (i % 7),
          accent: i % 5 === 0
        };
      });
    }

    function direction(x, y) {
      var wave = -0.28 + 0.55 * Math.sin(y / 106 + time * 0.20) + 0.36 * Math.sin(x / 165 - time * 0.17);
      if (mouse.active) {
        var dx = x - mouse.tx, dy = y - mouse.ty;
        var influence = Math.max(0, 1 - Math.hypot(dx, dy) / 154) * 1.2;
        wave += influence * Math.sin(Math.atan2(dy, dx) + Math.PI / 2 - wave);
      }
      return wave;
    }

    function draw(seconds) {
      time += seconds;
      tracers.forEach(function (tracer) {
        var heading = direction(tracer.x, tracer.y);
        tracer.x += Math.cos(heading) * tracer.speed * seconds;
        tracer.y += Math.sin(heading) * tracer.speed * seconds;
        if (tracer.x > W + margin) tracer.x = -margin;
        if (tracer.y > H + margin) tracer.y = -margin;
        if (tracer.y < -margin) tracer.y = H + margin;

        var x = tracer.x, y = tracer.y;
        var rgb = tracer.accent ? colB : colA;
        for (var segment = 0; segment < 6; segment++) {
          heading = direction(x, y);
          var nextX = x - Math.cos(heading) * 7;
          var nextY = y - Math.sin(heading) * 7;
          ctx.lineWidth = tracer.accent ? 1.65 : 1;
          ctx.strokeStyle = rgba(rgb, (tracer.accent ? 0.39 : 0.26) * (1 - segment / 6));
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(nextX, nextY);
          ctx.stroke();
          x = nextX;
          y = nextY;
        }
        dot(tracer.x, tracer.y, tracer.accent ? 1.9 : 1.3, rgba(rgb, 0.57));
      });
    }

    return { resize: resize, draw: draw };
  }

  function rgba(rgb, opacity) { return "rgba(" + rgb + "," + opacity + ")"; }

  function dot(x, y, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fill();
  }

  function draw(seconds) {
    ctx.clearRect(0, 0, W, H);
    if (effect) effect.draw(seconds, colA, colB);
    else drawNetwork();
  }

  var frame = null;
  var lastTime = null;

  function animate(timestamp) {
    var seconds = lastTime === null ? 0 : Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;
    if (!effect) step();
    draw(seconds);
    frame = requestAnimationFrame(animate);
  }

  function updateAnimation() {
    if (document.hidden || motion.matches) {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      lastTime = null;
      mouse.active = false;
      draw(0);
    } else if (frame === null) {
      lastScrollY = Math.max(0, window.scrollY);
      frame = requestAnimationFrame(animate);
    }
  }

  function point(event) {
    if (motion.matches) return;
    if (effect && effect.move) effect.move(event, mouse.active);
    mouse.tx = event.clientX;
    mouse.ty = event.clientY;
    if (!mouse.active) {
      mouse.x = mouse.tx;
      mouse.y = mouse.ty;
      mouse.active = true;
    }
    par.tx = -(mouse.tx / W - 0.5) * 40;
    par.ty = -(mouse.ty / H - 0.5) * 40;
  }

  function clearPointer() {
    mouse.active = false;
    par.tx = 0;
    par.ty = 0;
  }

  window.addEventListener("pointermove", point, { passive: true });
  window.addEventListener("pointerdown", function (event) {
    point(event);
    if (effect && effect.press && !motion.matches) effect.press(event);
  }, { passive: true });
  document.addEventListener("pointerleave", clearPointer);
  window.addEventListener("blur", clearPointer);
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", updateAnimation);
  motion.addEventListener("change", updateAnimation);
  root.addEventListener("themechange", function () {
    readColors();
    if (frame === null) draw(0);
  });

  readColors();
  resize();
  updateAnimation();
})();
