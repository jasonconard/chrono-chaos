type Task = () => Promise<unknown>;

/**
 * Une demande à la fois. Celles qui arrivent pendant ce temps se remplacent : seule
 * la dernière est faite. Rend vrai pour celle qui compte à la fin.
 */
export class Latest {
  private busy: Promise<unknown> = Promise.resolve();
  private asked = 0;
  private free = true;

  async run(task: Task): Promise<boolean> {
    const mine = ++this.asked;
    const last = () => mine === this.asked;
    while (!this.free) {
      await this.busy;
      if (!last()) {
        return false;
      }
    }
    this.free = false;
    const work = task();
    this.busy = work.then(
      () => (this.free = true),
      () => (this.free = true),
    );
    try {
      await work;
      return last();
    } catch (error) {
      if (last()) {
        throw error;
      }
      return false;
    }
  }
}
