const neutral = [0, 0, 0, 0, 0, 1];
const channels = ['x', 'y', 'rx', 'ry', 'rz', 'scale'];
const units = ['px', 'px', 'deg', 'deg', 'deg', ''];
const clamp = (value) => Math.max(-1, Math.min(1, value));

export function installSprings(header, reducedMotion) {
  for (const button of header.querySelectorAll('[data-spring]')) {
    const reflection = button.closest('.glass');
    const avatar = button.classList.contains('avatar');
    const position = [...neutral];
    const velocity = neutral.map(() => 0);
    let target = neutral;
    let frame = 0;
    let lastTime = 0;
    let pressed = false;
    let pointer;

    function tick(time) {
      const elapsed = lastTime ? Math.min((time - lastTime) / 1000, .032) : .016;
      lastTime = time;
      let moving = false;
      for (let index = 0; index < channels.length; index += 1) {
        // Small integration steps keep the damped spring stable on slower frames.
        const step = elapsed / 4;
        for (let sample = 0; sample < 4; sample += 1) {
          velocity[index] += (350 * (target[index] - position[index]) - 23 * velocity[index]) * step;
          position[index] += velocity[index] * step;
        }
        moving ||= Math.abs(position[index] - target[index]) > .001 || Math.abs(velocity[index]) > .01;
      }
      channels.forEach((channel, index) => {
        const value = moving ? position[index] : target[index];
        button.style.setProperty(`--spring-${channel}`, `${value.toFixed(4)}${units[index]}`);
      });
      if (moving) frame = requestAnimationFrame(tick);
      else {
        frame = 0;
        lastTime = 0;
      }
    }

    function update() {
      const [x, y] = pointer ?? [0, 0];
      target = pointer || pressed
        ? [x * 2.2, y * 1.5, -y * 4, x * 4, avatar ? x * 5 : x * 1.3, pressed ? .96 : (avatar ? 1.09 : 1.045)]
        : neutral;
      if (!frame && !reducedMotion.matches) frame = requestAnimationFrame(tick);
    }

    button.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
      const rect = button.getBoundingClientRect();
      pointer = [
        clamp((event.clientX - rect.left - rect.width / 2) / (rect.width / 2)),
        clamp((event.clientY - rect.top - rect.height / 2) / (rect.height / 2)),
      ];
      const surface = reflection.getBoundingClientRect();
      reflection.style.setProperty('--glint-x', `${100 * (event.clientX - surface.left) / surface.width}%`);
      reflection.style.setProperty('--glint-y', `${100 * (event.clientY - surface.top) / surface.height}%`);
      update();
    });

    function reset() {
      pointer = undefined;
      pressed = false;
      reflection.style.removeProperty('--glint-x');
      reflection.style.removeProperty('--glint-y');
      update();
    }

    button.addEventListener('pointerleave', reset);
    button.addEventListener('pointercancel', reset);
    button.addEventListener('pointerdown', () => { pressed = true; update(); });
    button.addEventListener('pointerup', () => { pressed = false; update(); });
    reducedMotion.addEventListener('change', reset);
  }
}
