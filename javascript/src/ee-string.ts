import * as ee from "@google/earthengine";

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

  /**
   * Format the string using values from a dictionary.
   *
   * @param template - Values to substitute, or an Earth Engine dictionary.
   * @returns A deferred Earth Engine string.
   * @throws {TypeError} If no string receiver is bound.
   * @example
   * import * as ee from "@google/earthengine";
   * import { install } from "@gee-community/geetools";
   *
   * install(ee);
   * const result = ee.String(
   *   "{greeting} developer, pi={number%.2f} start={start%tyyyy-MM-dd}"
   * ).geetools.format({
   *   greeting: "Hello",
   *   number: 3.1415,
   *   start: 1577836800000,
   * });
   */
  format(
    template: Record<string, unknown> | ee.EeDictionary
  ): ee.EeString {
    if (!this.obj) {
      throw new TypeError("format() requires an ee.String instance");
    }

    const api: any = ee; // eslint-disable-line @typescript-eslint/no-explicit-any
    const string: any = this.obj; // eslint-disable-line @typescript-eslint/no-explicit-any
    const matches = string.match("\\{([^\\}]+)\\}", "g");

    return api.String(
      matches.iterate((match: unknown, initial: unknown) => {
        const token = api.String(match);
        const parts = token.slice(1, -1).split("%");
        const keys = api.List.sequence(1, parts.size()).map((key: unknown) =>
          api.Number(key).toInt().format()
        );
        const relative = api.Dictionary.fromLists(keys, parts);
        const key = api.String(relative.get("1"));
        const value = api.Dictionary(template).get(key, "");
        const formatter = api.String(relative.get("2", ""));
        const isDate = formatter.match("^t.+").size().gt(0);
        const isNumber = parts.size().eq(2).And(isDate.Not());
        const formatted = api.Algorithms.If(
          isNumber,
          api.Number(value).format(api.String("%").cat(formatter)),
          api.Algorithms.If(
            isDate,
            api.Date(value).format(formatter.slice(1)),
            value
          )
        );

        return api.String(initial).replace(token, api.String(formatted));
      }, this.obj)
    );
  }
}
