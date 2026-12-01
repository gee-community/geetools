import type * as ee from "@google/earthengine";

declare module "@google/earthengine" {
  interface EeString {
    slice(start: number, end?: number): ee.EeString;
    toUpperCase(): ee.EeString;
    toLowerCase(): ee.EeString;
    readonly geetools: StringAccessor;
  }
}

export class StringAccessor {
  constructor(private readonly obj?: ee.EeString) {}

  capitalize(): ee.EeString {
    if (!this.obj) {
      throw new TypeError("capitalize() requires an ee.String instance");
    }
    return this.obj
      .slice(0, 1)
      .toUpperCase()
      .cat(this.obj.slice(1).toLowerCase());
  }
}
