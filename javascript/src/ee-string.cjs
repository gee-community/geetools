class StringAccessor {
  constructor(obj) {
    this._obj = obj;
  }

  capitalize() {
    if (!this._obj) {
      throw new TypeError("capitalize() requires an ee.String instance");
    }
    return this._obj
      .slice(0, 1)
      .toUpperCase()
      .cat(this._obj.slice(1).toLowerCase());
  }
}

module.exports = { StringAccessor };
