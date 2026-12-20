const ease = t => t * t * (3 - 2 * t);

export function createCargoDoor({ draw, changed, reduced = () => false }) {
  let value = 0, target = 0, frame = 0, timer;
  function move(open, immediate = false, handingOver = false) {
    clearTimeout(timer); cancelAnimationFrame(frame);
    target = Number(open);
    changed(Boolean(open), handingOver);
    if (immediate || reduced()) { value = target; draw(); return; }
    const from = value, start = performance.now();
    const animate = now => {
      const progress = Math.min(1, (now - start) / 340);
      value = from + (target - from) * ease(progress);
      draw();
      frame = progress < 1 ? requestAnimationFrame(animate) : 0;
    };
    frame = requestAnimationFrame(animate);
  }
  return {
    get amount() { return value; },
    get open() { return Boolean(target); },
    toggle() { move(!target); },
    close(immediate = false) { move(false, immediate); },
    deliver() {
      move(true, false, true);
      timer = setTimeout(() => move(false), 2200);
    },
    reset() {
      clearTimeout(timer);cancelAnimationFrame(frame);frame=0;value=target=0;
      changed(false, false);
    },
  };
}
