import type * as ee from "@google/earthengine";

declare module "@google/earthengine" {
  interface EeString {
    slice(start: number, end?: number): ee.EeString;
    toUpperCase(): ee.EeString;
    toLowerCase(): ee.EeString;
    readonly geetools: StringAccessor;
  }
}

/**
 * Chainable server-side helpers bound to an Earth Engine string.
 */
export class StringAccessor {
  /**
   * Bind an accessor to a string, or leave it unbound for class-level access.
   *
   * @param obj - String receiver, if accessed through an instance.
   */
  constructor(private readonly obj?: ee.EeString) {}

  /**
   * Uppercase the first character and lowercase the remainder.
   *
   * @returns A deferred Earth Engine string containing the capitalized value.
   * @throws {TypeError} If no string receiver is bound.
   */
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
