/** Barramento de eventos mínimo, sem dependências. */
export class EventBus {
  #map = new Map();

  on(name, fn) {
    if (!this.#map.has(name)) this.#map.set(name, new Set());
    this.#map.get(name).add(fn);
    return () => this.off(name, fn);
  }

  once(name, fn) {
    const off = this.on(name, (...args) => {
      off();
      fn(...args);
    });
    return off;
  }

  off(name, fn) {
    this.#map.get(name)?.delete(fn);
  }

  emit(name, detail) {
    for (const fn of [...(this.#map.get(name) ?? [])]) {
      try {
        fn(detail);
      } catch (err) {
        console.error(`[WinDroidOS] erro no listener de "${name}"`, err);
      }
    }
  }
}

export const bus = new EventBus();
