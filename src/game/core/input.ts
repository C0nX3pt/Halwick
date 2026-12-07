/** Merges keyboard and virtual joystick into a single movement vector. */
export class InputState {
  private keys = new Set<string>();
  joystick = { x: 0, z: 0 };

  keyDown(code: string) {
    this.keys.add(code);
  }
  keyUp(code: string) {
    this.keys.delete(code);
  }
  clear() {
    this.keys.clear();
    this.joystick.x = 0;
    this.joystick.z = 0;
  }

  vector() {
    let x = 0;
    let z = 0;
    const k = this.keys;
    if (k.has('KeyW') || k.has('ArrowUp')) z -= 1;
    if (k.has('KeyS') || k.has('ArrowDown')) z += 1;
    if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
    if (x !== 0 || z !== 0) {
      const l = Math.hypot(x, z);
      return { x: x / l, z: z / l };
    }
    const m = Math.hypot(this.joystick.x, this.joystick.z);
    if (m < 0.12) return { x: 0, z: 0 };
    const s = Math.min(1, m) / m;
    return { x: this.joystick.x * s, z: this.joystick.z * s };
  }
}
