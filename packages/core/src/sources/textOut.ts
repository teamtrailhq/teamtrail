/** Text being collected, up to a limit: past it, more is ignored and `full` says so. */
export class TextOut {
  private readonly parts: string[] = [];
  private length = 0;
  private last = '\n';

  constructor(private readonly limit: number) {}

  get full(): boolean {
    return this.length >= this.limit;
  }

  text(s: string): void {
    if (!s || this.full) return;
    this.parts.push(s);
    this.length += s.length;
    this.last = s[s.length - 1];
  }

  /** Starts a new line, unless one was just started. */
  newline(): void {
    if (this.last !== '\n') this.text('\n');
  }

  /** A space between words, unless there is already one. */
  space(): void {
    if (!/\s/.test(this.last)) this.text(' ');
  }

  toString(): string {
    return this.parts.join('');
  }
}
