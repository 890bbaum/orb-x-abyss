// A bounded, reusable dense array. Removal swaps in the last live entry.
export class Pool<T> {
  active: T[] = []
  private free: T[] = []
  constructor(
    private limit: number,
    private factory: () => T,
  ) {}
  take() {
    if (this.active.length >= this.limit) return
    const item = this.free.pop() ?? this.factory()
    this.active.push(item)
    return item
  }
  release(i: number) {
    const item = this.active[i],
      last = this.active.pop()!
    if (i < this.active.length) this.active[i] = last
    this.free.push(item)
  }
  clear() {
    while (this.active.length) this.release(this.active.length - 1)
  }
}
