/* Experimental backgrounds for the homepage preview. */
function createPortfolioParticleEffect(mode, ctx, pointer) {
  const tau = Math.PI * 2;
  let width = 0, height = 0, time = 0;
  let primary, secondary;
  let contacts = [], events = [];
  let rolloutOrigin = null, rolloutStart = 0;

  const limit = (value, min, max) => Math.max(min, Math.min(max, value));
  const mix = (a, b, amount) => a + (b - a) * amount;
  const sample = (index, salt) => {
    const value = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453;
    return value - Math.floor(value);
  };
  const color = (rgb, opacity) => `rgba(${rgb}, ${opacity})`;

  function dot(x, y, radius, rgb, opacity) {
    ctx.fillStyle = color(rgb, opacity);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, tau);
    ctx.fill();
  }

  function line(points, rgb, opacity, weight = 1) {
    if (points.length < 2) return;
    ctx.strokeStyle = color(rgb, opacity);
    ctx.lineWidth = weight;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.stroke();
  }

  function stereo() {
    const separation = Math.min(43, width * 0.11);
    const sweep = (time * 0.12 % 1) * width;
    for (let i = 0; i < 86; i++) {
      const x = width * mix(0.04, 0.89, sample(i, 2));
      const y = height * sample(i, 3);
      const disparity = separation * mix(0.38, 1, sample(i, 4));
      const distance = pointer.active ? Math.hypot(pointer.tx - x, pointer.ty - y) : Math.abs(x - sweep);
      const match = Math.max(0, 1 - distance / 118);
      line([[x, y], [x + disparity, y]], primary, 0.05 + match * 0.38);
      dot(x, y, 1.55 + match, primary, 0.16 + match * 0.43);
      dot(x + disparity, y, 1.65 + match, secondary, 0.24 + match * 0.53);
    }
  }

  function footsteps() {
    const gap = 42;
    for (const lane of [0.18, 0.79]) {
      for (let i = -1; i < Math.ceil(width / gap) + 1; i++) {
        const x = (i * gap + time * 22) % (width + gap);
        const phase = x / 129 + lane * 3;
        const side = i % 2 === 0 ? 1 : -1;
        const bend = pointer.active ? Math.max(0, 1 - Math.abs(pointer.tx - x) / 155) : 0;
        const centerY = height * lane + Math.sin(phase) * 29;
        const y = centerY + side * 11 + bend * limit((pointer.ty - centerY) * 0.34, -32, 32);
        const emphasis = Math.pow(Math.max(0, Math.cos((i * 0.51 - time) * 1.3)), 3);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.cos(phase) * 0.28 + side * 0.14);
        ctx.fillStyle = color(side > 0 ? primary : secondary, 0.11 + emphasis * 0.24);
        ctx.beginPath();
        ctx.ellipse(-3, 0, 4, 2.5, 0, 0, tau);
        ctx.ellipse(3, 0, 4.5, 3.15, 0, 0, tau);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function arm() {
    const upper = 0.48, lower = 0.38;
    const wristOffset = 0.06, wristLength = 0.055, gripLength = 0.07;
    const reach = upper + lower + wristOffset + wristLength + gripLength;
    const cx = width * 0.5, cy = height * 0.51;
    const spanX = width * 0.47, spanY = height * 0.45;
    const tilt = Math.PI / 7;
    const sinTilt = Math.sin(tilt), cosTilt = Math.cos(tilt);
    const project = ([x, y, z]) => [cx + x / reach * spanX, cy + (y * sinTilt - z * cosTilt) / reach * spanY];
    const offset = (point, axis, distance) => point.map((coordinate, index) => coordinate + axis[index] * distance);

    // Project the reach envelope; the rings make its extent visible behind the arm.
    for (let ring = 1; ring <= 7; ring++) {
      const radius = ring / 7;
      const count = 9 + ring * 8;
      for (let i = 0; i < count; i++) {
        const bearing = (i + ring * 0.37) / count * tau;
        const x = cx + spanX * radius * Math.cos(bearing);
        const y = cy + spanY * radius * Math.sin(bearing);
        const near = pointer.active ? Math.max(0, 1 - Math.hypot(x - pointer.tx, y - pointer.ty) / 104) : 0;
        dot(x, y, 1.25 + 0.8 * near, near ? secondary : primary, (ring === 7 ? 0.27 : 0.16) + 0.34 * near);
      }
    }

    // The first three axes position the wrist in 3D. Depth varies as the camera-plane target moves.
    const x = pointer.active ? (pointer.tx - cx) / spanX * reach : 0.58 * Math.cos(time * 0.47 + 2.1);
    const vertical = pointer.active ? (pointer.ty - cy) / spanY * reach : 0.56 * Math.sin(time * 0.34 - 0.85);
    const depth = 0.15 + 0.19 * Math.sin(time * 0.56 + x);
    const y = vertical * sinTilt + depth * cosTilt;
    const z = -vertical * cosTilt + depth * sinTilt;
    const yaw = Math.atan2(y, x);
    const horizontal = Math.hypot(x, y);
    const distance = limit(Math.hypot(horizontal, z), upper - lower + 0.01, upper + lower - 0.01);
    const bend = Math.acos(limit((distance ** 2 - upper ** 2 - lower ** 2) / (2 * upper * lower), -1, 1));
    const shoulder = Math.atan2(z, horizontal) - Math.atan2(lower * Math.sin(bend), upper + lower * Math.cos(bend));
    const axis = (pitch) => [Math.cos(yaw) * Math.cos(pitch), Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch)];
    const hub = [0, 0, 0];
    const elbow = offset(hub, axis(shoulder), upper);
    const forearm = axis(shoulder + bend);
    const wristRoll = offset(elbow, forearm, lower);

    // Wrist roll rotates the pitch plane. The final roll turns the gripper jaws.
    const roll = time * 0.42 + Math.sin(yaw) * 0.65;
    const pitch = 0.7 * Math.sin(time * 0.8 + 0.9);
    const gripperRoll = time * 0.92 + vertical;
    const side = [-Math.sin(yaw), Math.cos(yaw), 0];
    const normal = axis(shoulder + bend + Math.PI / 2);
    const wristPlane = normal.map((value, index) => value * Math.cos(roll) + side[index] * Math.sin(roll));
    const toolAxis = forearm.map((value, index) => value * Math.cos(pitch) + wristPlane[index] * Math.sin(pitch));
    const jawVertical = wristPlane.map((value, index) => value * Math.cos(pitch) - forearm[index] * Math.sin(pitch));
    const jawHorizontal = side.map((value, index) => value * Math.cos(roll) - normal[index] * Math.sin(roll));
    const jawAxis = jawVertical.map((value, index) => value * Math.cos(gripperRoll) + jawHorizontal[index] * Math.sin(gripperRoll));
    const wristPitch = offset(wristRoll, forearm, wristOffset);
    const toolRoll = offset(wristPitch, toolAxis, wristLength);
    const tip = offset(toolRoll, toolAxis, gripLength);
    const joints = [[0, 0, -0.17], hub, elbow, wristRoll, wristPitch, toolRoll].map(project);
    line(joints, primary, 0.13, 10);
    line(joints, primary, 0.7, 2.2);
    joints.forEach(([jx, jy], index) => {
      dot(jx, jy, index < 3 ? 5 : 3.15, primary, 0.69);
      dot(jx, jy, index < 3 ? 2 : 1.25, secondary, 0.92);
    });
    for (const side of [-1, 1]) {
      const knuckle = offset(toolRoll, jawAxis, side * 0.042);
      const finger = offset(knuckle, toolAxis, gripLength);
      line([toolRoll, knuckle, finger, offset(tip, jawAxis, side * 0.023)].map(project), primary, 0.76, 1.7);
    }
  }

  function slam() {
    const progress = (time / 12 + 0.23) % 1;
    const closure = limit((progress - 0.76) / 0.14, 0, 1);
    const drift = 1 - closure * closure * (3 - 2 * closure);
    const route = (fraction, error) => {
      const angle = fraction * tau - Math.PI / 2;
      return [
        width * (0.69 + (0.24 + 0.024 * Math.cos(3 * angle)) * Math.cos(angle) + fraction * error * 0.09),
        height * (0.58 + (0.29 + 0.035 * Math.sin(2 * angle)) * Math.sin(angle) - fraction * error * 0.08)
      ];
    };
    for (let i = 0; i < 55; i++) {
      const [x, y] = route(i / 55, 0);
      dot(x, y, i % 7 === 0 ? 2.2 : 1.05, secondary, i % 7 === 0 ? 0.56 : 0.28);
    }
    const traced = Array.from({ length: 65 }, (_, i) => route(i / 64 * progress, drift));
    line(traced, primary, 0.42, 1.5);
    dot(...traced[traced.length - 1], 4, primary, 0.69);
    if (closure > 0) dot(...route(0, 0), 3 + closure * 5, secondary, 0.57 * closure);
  }

  function rollouts() {
    const start = rolloutOrigin || [width * 0.27, height * 0.68];
    const phase = ((time - rolloutStart) / 5.8 + 0.36) % 1;
    const progress = Math.min(1, phase * 1.8);
    const heading = start[0] > width * 0.64 ? -1 : 1;
    const reach = heading > 0 ? width - start[0] : start[0];
    for (let branch = 0; branch < 9; branch++) {
      const selected = branch === 3;
      const visibility = selected ? 0.21 + 0.43 * phase : 0.27 * (1 - phase * 0.67);
      const spread = (branch - 4) * height * 0.048;
      const points = Array.from({ length: 25 }, (_, index) => {
        const t = index / 24 * progress;
        return [
          start[0] + heading * t * reach * (0.74 + sample(branch, 6) * 0.21),
          start[1] + t * (height * (start[1] > height * 0.5 ? -0.22 : 0.22) + t * spread) + Math.sin(t * Math.PI) * spread
        ];
      });
      const rgb = selected ? primary : secondary;
      line(points, rgb, visibility, selected ? 2 : 1.15);
      dot(...points[24], selected ? 3.2 : 1.8, rgb, visibility + 0.1);
    }
    dot(...start, 4, primary, 0.48);
  }

  function machining() {
    const outline = [[-1, -0.62], [-0.64, -1], [0.68, -1], [1, -0.55], [1, 0.57], [0.54, 1], [-0.67, 1], [-1, 0.62]];
    const size = Math.min(width * 0.305, height * 0.33);
    const center = [width * 0.65, height * 0.59];
    const toolpath = (index, scale) => [
      center[0] + outline[index][0] * size * scale,
      center[1] + outline[index][1] * size * scale * 0.72
    ];
    for (let pass = 0; pass < 7; pass++) {
      const scale = 1 - pass * 0.089;
      const path = outline.map((_, index) => toolpath(index, scale));
      line([...path, path[0]], primary, pass === 0 ? 0.28 : 0.13);
    }
    const position = (time * 0.46 + 4.7) % outline.length;
    for (let i = 10; i >= 0; i--) {
      const t = (position + outline.length - i * 0.13) % outline.length;
      const index = Math.floor(t);
      const a = toolpath(index, 0.82);
      const b = toolpath((index + 1) % outline.length, 0.82);
      dot(mix(a[0], b[0], t - index), mix(a[1], b[1], t - index), i ? 1.4 : 4, i ? primary : secondary, 0.68 - i * 0.056);
    }
  }

  function calibration() {
    const yaw = pointer.active ? (pointer.tx / width - 0.5) * 0.62 : Math.sin(time * 0.41) * 0.15;
    const pitch = pointer.active ? (pointer.ty / height - 0.5) * 0.48 : Math.cos(time * 0.35) * 0.1;
    const spacing = limit(width / 15, 29, 83);
    for (let row = -4; row <= 4; row++) {
      for (let col = -6; col <= 6; col++) {
        const depth = 1 + yaw * col / 6 + pitch * row / 4;
        const x = width * 0.53 + (col + row * yaw * 0.37) * spacing / depth;
        const y = height * 0.54 + (row + col * pitch * 0.37) * spacing * 0.77 / depth;
        const match = col % 3 === 0 && row % 2 === 0;
        const opacity = match ? 0.37 : 0.15;
        dot(x, y, match ? 2 : 1.25, primary, opacity);
        if (match) {
          line([[x - 6, y - 1], [x - 6, y - 6], [x - 1, y - 6]], secondary, 0.55);
          line([[x + 1, y + 6], [x + 6, y + 6], [x + 6, y + 1]], secondary, 0.55);
        }
      }
    }
  }

  function tactile() {
    contacts = contacts.filter(contact => time - contact.time < 0.8);
    const spacing = limit(width / 27, 22, 45);
    for (let y = spacing / 2; y < height; y += spacing) {
      for (let x = spacing / 2; x < width; x += spacing) {
        let pressure = 0;
        for (const contact of contacts) {
          const spread = contact.spread;
          const proximity = Math.max(0, 1 - Math.hypot(contact.x - x, contact.y - y) / spread);
          pressure = Math.max(pressure, proximity * (1 - (time - contact.time) / 0.8));
        }
        const radius = 1.1 + pressure * 4.7;
        ctx.fillStyle = color(pressure > 0.55 ? primary : secondary, 0.16 + pressure * 0.62);
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
    }
  }

  function registration() {
    const alignment = (1 - Math.cos(time * 0.48 + 0.75)) / 2;
    const offset = 1 - alignment;
    const size = Math.min(width * 0.33, height * 0.39);
    const sin = Math.sin(offset * 0.56), cos = Math.cos(offset * 0.56);
    const cx = width * 0.65, cy = height * 0.59;
    for (let i = 0; i < 132; i++) {
      const theta = i * 2.39996;
      const radius = (0.38 + 0.42 * Math.sqrt(sample(i, 7)) + 0.12 * Math.cos(3 * theta)) * size;
      const x = Math.cos(theta) * radius;
      const y = Math.sin(theta) * radius * 0.79;
      const shiftedX = x * cos - y * sin - size * 0.66 * offset;
      const shiftedY = x * sin + y * cos + size * 0.33 * offset;
      dot(cx + x, cy + y, 1.7 + alignment * 0.45, primary, 0.21 + alignment * 0.33);
      dot(cx + shiftedX, cy + shiftedY, 1.55, secondary, 0.37);
      if (i % 14 === 0 && offset < 0.35) {
        line([[cx + x, cy + y], [cx + shiftedX, cy + shiftedY]], primary, 0.27 * alignment);
      }
    }
  }

  function eventCamera() {
    events = events.filter(event => time - event.time < 0.38);
    for (const event of events) {
      const intensity = 1 - (time - event.time) / 0.38;
      dot(event.x, event.y, 0.7 + intensity * 1.8, event.positive ? primary : secondary, intensity * 0.88);
    }
  }

  const effects = new Map([
    ["stereo", { draw: stereo }],
    ["footsteps", { draw: footsteps }],
    ["arm", { draw: arm }],
    ["slam", { draw: slam }],
    ["rollouts", {
      draw: rollouts,
      press(event) {
        rolloutOrigin = [event.clientX, event.clientY];
        rolloutStart = time;
      }
    }],
    ["machining", { draw: machining }],
    ["calibration", { draw: calibration }],
    ["tactile", {
      draw: tactile,
      move(event) {
        const last = contacts[contacts.length - 1];
        if (!last || Math.hypot(event.clientX - last.x, event.clientY - last.y) > 15) {
          contacts = [...contacts.slice(-23), { x: event.clientX, y: event.clientY, time, spread: 82 }];
        }
      },
      press(event) {
        contacts = [...contacts.slice(-23), { x: event.clientX, y: event.clientY, time, spread: 113 }];
      }
    }],
    ["registration", { draw: registration }],
    ["event-camera", {
      draw: eventCamera,
      move(event, active) {
        if (!active) return;
        const dx = event.clientX - pointer.tx, dy = event.clientY - pointer.ty;
        const distance = Math.hypot(dx, dy);
        if (distance < 2) return;
        const nx = dy / distance, ny = -dx / distance;
        const count = limit(Math.ceil(distance / 5), 2, 18);
        const burst = [];
        for (let i = 0; i < count; i++) {
          const x = mix(pointer.tx, event.clientX, (i + 1) / count);
          const y = mix(pointer.ty, event.clientY, (i + 1) / count);
          const gap = 4 + sample(i, 8) * 11;
          burst.push({ x: x + nx * gap, y: y + ny * gap, time, positive: true });
          burst.push({ x: x - nx * gap, y: y - ny * gap, time, positive: false });
        }
        events = [...events.slice(-(260 - burst.length)), ...burst];
      }
    }]
  ]);
  const selected = effects.get(mode);
  if (!selected) return null;
  return {
    resize(w, h) {
      width = Math.max(w, 1);
      height = Math.max(h, 1);
      contacts = [];
      events = [];
      rolloutOrigin = null;
    },
    draw(seconds, first, second) {
      time += seconds;
      primary = first;
      secondary = second;
      selected.draw();
    },
    move: selected.move,
    press: selected.press
  };
}
