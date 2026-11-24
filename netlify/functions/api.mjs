// FICHIER GENERE par "npm run build:function" (backend/scripts/build-function.js) : ne pas modifier a la main.
import { createRequire as __azCreateRequire } from 'node:module';
const require = __azCreateRequire(import.meta.url);

// node_modules/hono/dist/utils/body.js
var parseBody = async (request, options = /* @__PURE__ */ Object.create(null)) => {
  const { all = false, dot = false } = options;
  const headers = request instanceof HonoRequest ? request.raw.headers : request.headers;
  const contentType = headers.get("Content-Type");
  if (contentType?.startsWith("multipart/form-data") || contentType?.startsWith("application/x-www-form-urlencoded")) {
    return parseFormData(request, { all, dot });
  }
  return {};
};
async function parseFormData(request, options) {
  const formData = await request.formData();
  if (formData) {
    return convertFormDataToBodyData(formData, options);
  }
  return {};
}
function convertFormDataToBodyData(formData, options) {
  const form = /* @__PURE__ */ Object.create(null);
  formData.forEach((value, key) => {
    const shouldParseAllValues = options.all || key.endsWith("[]");
    if (!shouldParseAllValues) {
      form[key] = value;
    } else {
      handleParsingAllValues(form, key, value);
    }
  });
  if (options.dot) {
    Object.entries(form).forEach(([key, value]) => {
      const shouldParseDotValues = key.includes(".");
      if (shouldParseDotValues) {
        handleParsingNestedValues(form, key, value);
        delete form[key];
      }
    });
  }
  return form;
}
var handleParsingAllValues = (form, key, value) => {
  if (form[key] !== void 0) {
    if (Array.isArray(form[key])) {
      ;
      form[key].push(value);
    } else {
      form[key] = [form[key], value];
    }
  } else {
    form[key] = value;
  }
};
var handleParsingNestedValues = (form, key, value) => {
  let nestedForm = form;
  const keys = key.split(".");
  keys.forEach((key2, index) => {
    if (index === keys.length - 1) {
      nestedForm[key2] = value;
    } else {
      if (!nestedForm[key2] || typeof nestedForm[key2] !== "object" || Array.isArray(nestedForm[key2]) || nestedForm[key2] instanceof File) {
        nestedForm[key2] = /* @__PURE__ */ Object.create(null);
      }
      nestedForm = nestedForm[key2];
    }
  });
};

// node_modules/hono/dist/utils/url.js
var splitPath = (path) => {
  const paths = path.split("/");
  if (paths[0] === "") {
    paths.shift();
  }
  return paths;
};
var splitRoutingPath = (routePath) => {
  const { groups, path } = extractGroupsFromPath(routePath);
  const paths = splitPath(path);
  return replaceGroupMarks(paths, groups);
};
var extractGroupsFromPath = (path) => {
  const groups = [];
  path = path.replace(/\{[^}]+\}/g, (match, index) => {
    const mark = `@${index}`;
    groups.push([mark, match]);
    return mark;
  });
  return { groups, path };
};
var replaceGroupMarks = (paths, groups) => {
  for (let i = groups.length - 1; i >= 0; i--) {
    const [mark] = groups[i];
    for (let j = paths.length - 1; j >= 0; j--) {
      if (paths[j].includes(mark)) {
        paths[j] = paths[j].replace(mark, groups[i][1]);
        break;
      }
    }
  }
  return paths;
};
var patternCache = {};
var getPattern = (label) => {
  if (label === "*") {
    return "*";
  }
  const match = label.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
  if (match) {
    if (!patternCache[label]) {
      if (match[2]) {
        patternCache[label] = [label, match[1], new RegExp("^" + match[2] + "$")];
      } else {
        patternCache[label] = [label, match[1], true];
      }
    }
    return patternCache[label];
  }
  return null;
};
var tryDecode = (str, decoder2) => {
  try {
    return decoder2(str);
  } catch {
    return str.replace(/(?:%[0-9A-Fa-f]{2})+/g, (match) => {
      try {
        return decoder2(match);
      } catch {
        return match;
      }
    });
  }
};
var tryDecodeURI = (str) => tryDecode(str, decodeURI);
var getPath = (request) => {
  const url = request.url;
  const start = url.indexOf("/", 8);
  let i = start;
  for (; i < url.length; i++) {
    const charCode = url.charCodeAt(i);
    if (charCode === 37) {
      const queryIndex = url.indexOf("?", i);
      const path = url.slice(start, queryIndex === -1 ? void 0 : queryIndex);
      return tryDecodeURI(path.includes("%25") ? path.replace(/%25/g, "%2525") : path);
    } else if (charCode === 63) {
      break;
    }
  }
  return url.slice(start, i);
};
var getPathNoStrict = (request) => {
  const result = getPath(request);
  return result.length > 1 && result.at(-1) === "/" ? result.slice(0, -1) : result;
};
var mergePath = (...paths) => {
  let p = "";
  let endsWithSlash = false;
  for (let path of paths) {
    if (p.at(-1) === "/") {
      p = p.slice(0, -1);
      endsWithSlash = true;
    }
    if (path[0] !== "/") {
      path = `/${path}`;
    }
    if (path === "/" && endsWithSlash) {
      p = `${p}/`;
    } else if (path !== "/") {
      p = `${p}${path}`;
    }
    if (path === "/" && p === "") {
      p = "/";
    }
  }
  return p;
};
var checkOptionalParameter = (path) => {
  if (!path.match(/\:.+\?$/)) {
    return null;
  }
  const segments = path.split("/");
  const results = [];
  let basePath = "";
  segments.forEach((segment) => {
    if (segment !== "" && !/\:/.test(segment)) {
      basePath += "/" + segment;
    } else if (/\:/.test(segment)) {
      if (/\?/.test(segment)) {
        if (results.length === 0 && basePath === "") {
          results.push("/");
        } else {
          results.push(basePath);
        }
        const optionalSegment = segment.replace("?", "");
        basePath += "/" + optionalSegment;
        results.push(basePath);
      } else {
        basePath += "/" + segment;
      }
    }
  });
  return results.filter((v2, i, a) => a.indexOf(v2) === i);
};
var _decodeURI = (value) => {
  if (!/[%+]/.test(value)) {
    return value;
  }
  if (value.indexOf("+") !== -1) {
    value = value.replace(/\+/g, " ");
  }
  return value.indexOf("%") !== -1 ? decodeURIComponent_(value) : value;
};
var _getQueryParam = (url, key, multiple) => {
  let encoded;
  if (!multiple && key && !/[%+]/.test(key)) {
    let keyIndex2 = url.indexOf(`?${key}`, 8);
    if (keyIndex2 === -1) {
      keyIndex2 = url.indexOf(`&${key}`, 8);
    }
    while (keyIndex2 !== -1) {
      const trailingKeyCode = url.charCodeAt(keyIndex2 + key.length + 1);
      if (trailingKeyCode === 61) {
        const valueIndex = keyIndex2 + key.length + 2;
        const endIndex = url.indexOf("&", valueIndex);
        return _decodeURI(url.slice(valueIndex, endIndex === -1 ? void 0 : endIndex));
      } else if (trailingKeyCode == 38 || isNaN(trailingKeyCode)) {
        return "";
      }
      keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    }
    encoded = /[%+]/.test(url);
    if (!encoded) {
      return void 0;
    }
  }
  const results = {};
  encoded ??= /[%+]/.test(url);
  let keyIndex = url.indexOf("?", 8);
  while (keyIndex !== -1) {
    const nextKeyIndex = url.indexOf("&", keyIndex + 1);
    let valueIndex = url.indexOf("=", keyIndex);
    if (valueIndex > nextKeyIndex && nextKeyIndex !== -1) {
      valueIndex = -1;
    }
    let name = url.slice(
      keyIndex + 1,
      valueIndex === -1 ? nextKeyIndex === -1 ? void 0 : nextKeyIndex : valueIndex
    );
    if (encoded) {
      name = _decodeURI(name);
    }
    keyIndex = nextKeyIndex;
    if (name === "") {
      continue;
    }
    let value;
    if (valueIndex === -1) {
      value = "";
    } else {
      value = url.slice(valueIndex + 1, nextKeyIndex === -1 ? void 0 : nextKeyIndex);
      if (encoded) {
        value = _decodeURI(value);
      }
    }
    if (multiple) {
      if (!(results[name] && Array.isArray(results[name]))) {
        results[name] = [];
      }
      ;
      results[name].push(value);
    } else {
      results[name] ??= value;
    }
  }
  return key ? results[key] : results;
};
var getQueryParam = _getQueryParam;
var getQueryParams = (url, key) => {
  return _getQueryParam(url, key, true);
};
var decodeURIComponent_ = decodeURIComponent;

// node_modules/hono/dist/request.js
var tryDecodeURIComponent = (str) => tryDecode(str, decodeURIComponent_);
var HonoRequest = class {
  raw;
  #validatedData;
  #matchResult;
  routeIndex = 0;
  path;
  bodyCache = {};
  constructor(request, path = "/", matchResult = [[]]) {
    this.raw = request;
    this.path = path;
    this.#matchResult = matchResult;
    this.#validatedData = {};
  }
  param(key) {
    return key ? this.#getDecodedParam(key) : this.#getAllDecodedParams();
  }
  #getDecodedParam(key) {
    const paramKey = this.#matchResult[0][this.routeIndex][1][key];
    const param = this.#getParamValue(paramKey);
    return param ? /\%/.test(param) ? tryDecodeURIComponent(param) : param : void 0;
  }
  #getAllDecodedParams() {
    const decoded = {};
    const keys = Object.keys(this.#matchResult[0][this.routeIndex][1]);
    for (const key of keys) {
      const value = this.#getParamValue(this.#matchResult[0][this.routeIndex][1][key]);
      if (value && typeof value === "string") {
        decoded[key] = /\%/.test(value) ? tryDecodeURIComponent(value) : value;
      }
    }
    return decoded;
  }
  #getParamValue(paramKey) {
    return this.#matchResult[1] ? this.#matchResult[1][paramKey] : paramKey;
  }
  query(key) {
    return getQueryParam(this.url, key);
  }
  queries(key) {
    return getQueryParams(this.url, key);
  }
  header(name) {
    if (name) {
      return this.raw.headers.get(name.toLowerCase()) ?? void 0;
    }
    const headerData = {};
    this.raw.headers.forEach((value, key) => {
      headerData[key] = value;
    });
    return headerData;
  }
  async parseBody(options) {
    return this.bodyCache.parsedBody ??= await parseBody(this, options);
  }
  #cachedBody = (key) => {
    const { bodyCache, raw: raw2 } = this;
    const cachedBody = bodyCache[key];
    if (cachedBody) {
      return cachedBody;
    }
    const anyCachedKey = Object.keys(bodyCache)[0];
    if (anyCachedKey) {
      return bodyCache[anyCachedKey].then((body) => {
        if (anyCachedKey === "json") {
          body = JSON.stringify(body);
        }
        return new Response(body)[key]();
      });
    }
    return bodyCache[key] = raw2[key]();
  };
  json() {
    return this.#cachedBody("json");
  }
  text() {
    return this.#cachedBody("text");
  }
  arrayBuffer() {
    return this.#cachedBody("arrayBuffer");
  }
  blob() {
    return this.#cachedBody("blob");
  }
  formData() {
    return this.#cachedBody("formData");
  }
  addValidatedData(target, data) {
    this.#validatedData[target] = data;
  }
  valid(target) {
    return this.#validatedData[target];
  }
  get url() {
    return this.raw.url;
  }
  get method() {
    return this.raw.method;
  }
  get matchedRoutes() {
    return this.#matchResult[0].map(([[, route]]) => route);
  }
  get routePath() {
    return this.#matchResult[0].map(([[, route]]) => route)[this.routeIndex].path;
  }
};

// node_modules/hono/dist/utils/html.js
var HtmlEscapedCallbackPhase = {
  Stringify: 1,
  BeforeStream: 2,
  Stream: 3
};
var raw = (value, callbacks) => {
  const escapedString = new String(value);
  escapedString.isEscaped = true;
  escapedString.callbacks = callbacks;
  return escapedString;
};
var resolveCallback = async (str, phase, preserveCallbacks, context, buffer2) => {
  if (typeof str === "object" && !(str instanceof String)) {
    if (!(str instanceof Promise)) {
      str = str.toString();
    }
    if (str instanceof Promise) {
      str = await str;
    }
  }
  const callbacks = str.callbacks;
  if (!callbacks?.length) {
    return Promise.resolve(str);
  }
  if (buffer2) {
    buffer2[0] += str;
  } else {
    buffer2 = [str];
  }
  const resStr = Promise.all(callbacks.map((c) => c({ phase, buffer: buffer2, context }))).then(
    (res) => Promise.all(
      res.filter(Boolean).map((str2) => resolveCallback(str2, phase, false, context, buffer2))
    ).then(() => buffer2[0])
  );
  if (preserveCallbacks) {
    return raw(await resStr, callbacks);
  } else {
    return resStr;
  }
};

// node_modules/hono/dist/context.js
var TEXT_PLAIN = "text/plain; charset=UTF-8";
var setHeaders = (headers, map = {}) => {
  for (const key of Object.keys(map)) {
    headers.set(key, map[key]);
  }
  return headers;
};
var Context = class {
  #rawRequest;
  #req;
  env = {};
  #var;
  finalized = false;
  error;
  #status = 200;
  #executionCtx;
  #headers;
  #preparedHeaders;
  #res;
  #isFresh = true;
  #layout;
  #renderer;
  #notFoundHandler;
  #matchResult;
  #path;
  constructor(req, options) {
    this.#rawRequest = req;
    if (options) {
      this.#executionCtx = options.executionCtx;
      this.env = options.env;
      this.#notFoundHandler = options.notFoundHandler;
      this.#path = options.path;
      this.#matchResult = options.matchResult;
    }
  }
  get req() {
    this.#req ??= new HonoRequest(this.#rawRequest, this.#path, this.#matchResult);
    return this.#req;
  }
  get event() {
    if (this.#executionCtx && "respondWith" in this.#executionCtx) {
      return this.#executionCtx;
    } else {
      throw Error("This context has no FetchEvent");
    }
  }
  get executionCtx() {
    if (this.#executionCtx) {
      return this.#executionCtx;
    } else {
      throw Error("This context has no ExecutionContext");
    }
  }
  get res() {
    this.#isFresh = false;
    return this.#res ||= new Response("404 Not Found", { status: 404 });
  }
  set res(_res) {
    this.#isFresh = false;
    if (this.#res && _res) {
      try {
        for (const [k, v2] of this.#res.headers.entries()) {
          if (k === "content-type") {
            continue;
          }
          if (k === "set-cookie") {
            const cookies = this.#res.headers.getSetCookie();
            _res.headers.delete("set-cookie");
            for (const cookie of cookies) {
              _res.headers.append("set-cookie", cookie);
            }
          } else {
            _res.headers.set(k, v2);
          }
        }
      } catch (e) {
        if (e instanceof TypeError && e.message.includes("immutable")) {
          this.res = new Response(_res.body, {
            headers: _res.headers,
            status: _res.status
          });
          return;
        } else {
          throw e;
        }
      }
    }
    this.#res = _res;
    this.finalized = true;
  }
  render = (...args) => {
    this.#renderer ??= (content) => this.html(content);
    return this.#renderer(...args);
  };
  setLayout = (layout) => this.#layout = layout;
  getLayout = () => this.#layout;
  setRenderer = (renderer) => {
    this.#renderer = renderer;
  };
  header = (name, value, options) => {
    if (value === void 0) {
      if (this.#headers) {
        this.#headers.delete(name);
      } else if (this.#preparedHeaders) {
        delete this.#preparedHeaders[name.toLocaleLowerCase()];
      }
      if (this.finalized) {
        this.res.headers.delete(name);
      }
      return;
    }
    if (options?.append) {
      if (!this.#headers) {
        this.#isFresh = false;
        this.#headers = new Headers(this.#preparedHeaders);
        this.#preparedHeaders = {};
      }
      this.#headers.append(name, value);
    } else {
      if (this.#headers) {
        this.#headers.set(name, value);
      } else {
        this.#preparedHeaders ??= {};
        this.#preparedHeaders[name.toLowerCase()] = value;
      }
    }
    if (this.finalized) {
      if (options?.append) {
        this.res.headers.append(name, value);
      } else {
        this.res.headers.set(name, value);
      }
    }
  };
  status = (status) => {
    this.#isFresh = false;
    this.#status = status;
  };
  set = (key, value) => {
    this.#var ??= /* @__PURE__ */ new Map();
    this.#var.set(key, value);
  };
  get = (key) => {
    return this.#var ? this.#var.get(key) : void 0;
  };
  get var() {
    if (!this.#var) {
      return {};
    }
    return Object.fromEntries(this.#var);
  }
  #newResponse(data, arg, headers) {
    if (this.#isFresh && !headers && !arg && this.#status === 200) {
      return new Response(data, {
        headers: this.#preparedHeaders
      });
    }
    if (arg && typeof arg !== "number") {
      const header = new Headers(arg.headers);
      if (this.#headers) {
        this.#headers.forEach((v2, k) => {
          if (k === "set-cookie") {
            header.append(k, v2);
          } else {
            header.set(k, v2);
          }
        });
      }
      const headers2 = setHeaders(header, this.#preparedHeaders);
      return new Response(data, {
        headers: headers2,
        status: arg.status ?? this.#status
      });
    }
    const status = typeof arg === "number" ? arg : this.#status;
    this.#preparedHeaders ??= {};
    this.#headers ??= new Headers();
    setHeaders(this.#headers, this.#preparedHeaders);
    if (this.#res) {
      this.#res.headers.forEach((v2, k) => {
        if (k === "set-cookie") {
          this.#headers?.append(k, v2);
        } else {
          this.#headers?.set(k, v2);
        }
      });
      setHeaders(this.#headers, this.#preparedHeaders);
    }
    headers ??= {};
    for (const [k, v2] of Object.entries(headers)) {
      if (typeof v2 === "string") {
        this.#headers.set(k, v2);
      } else {
        this.#headers.delete(k);
        for (const v22 of v2) {
          this.#headers.append(k, v22);
        }
      }
    }
    return new Response(data, {
      status,
      headers: this.#headers
    });
  }
  newResponse = (...args) => this.#newResponse(...args);
  body = (data, arg, headers) => {
    return typeof arg === "number" ? this.#newResponse(data, arg, headers) : this.#newResponse(data, arg);
  };
  text = (text, arg, headers) => {
    if (!this.#preparedHeaders) {
      if (this.#isFresh && !headers && !arg) {
        return new Response(text);
      }
      this.#preparedHeaders = {};
    }
    this.#preparedHeaders["content-type"] = TEXT_PLAIN;
    return typeof arg === "number" ? this.#newResponse(text, arg, headers) : this.#newResponse(text, arg);
  };
  json = (object, arg, headers) => {
    const body = JSON.stringify(object);
    this.#preparedHeaders ??= {};
    this.#preparedHeaders["content-type"] = "application/json";
    return typeof arg === "number" ? this.#newResponse(body, arg, headers) : this.#newResponse(body, arg);
  };
  html = (html, arg, headers) => {
    this.#preparedHeaders ??= {};
    this.#preparedHeaders["content-type"] = "text/html; charset=UTF-8";
    if (typeof html === "object") {
      return resolveCallback(html, HtmlEscapedCallbackPhase.Stringify, false, {}).then((html2) => {
        return typeof arg === "number" ? this.#newResponse(html2, arg, headers) : this.#newResponse(html2, arg);
      });
    }
    return typeof arg === "number" ? this.#newResponse(html, arg, headers) : this.#newResponse(html, arg);
  };
  redirect = (location, status) => {
    this.#headers ??= new Headers();
    this.#headers.set("Location", String(location));
    return this.newResponse(null, status ?? 302);
  };
  notFound = () => {
    this.#notFoundHandler ??= () => new Response();
    return this.#notFoundHandler(this);
  };
};

// node_modules/hono/dist/compose.js
var compose = (middleware, onError, onNotFound) => {
  return (context, next) => {
    let index = -1;
    const isContext = context instanceof Context;
    return dispatch(0);
    async function dispatch(i) {
      if (i <= index) {
        throw new Error("next() called multiple times");
      }
      index = i;
      let res;
      let isError = false;
      let handler;
      if (middleware[i]) {
        handler = middleware[i][0][0];
        if (isContext) {
          context.req.routeIndex = i;
        }
      } else {
        handler = i === middleware.length && next || void 0;
      }
      if (!handler) {
        if (isContext && context.finalized === false && onNotFound) {
          res = await onNotFound(context);
        }
      } else {
        try {
          res = await handler(context, () => {
            return dispatch(i + 1);
          });
        } catch (err) {
          if (err instanceof Error && isContext && onError) {
            context.error = err;
            res = await onError(err, context);
            isError = true;
          } else {
            throw err;
          }
        }
      }
      if (res && (context.finalized === false || isError)) {
        context.res = res;
      }
      return context;
    }
  };
};

// node_modules/hono/dist/router.js
var METHOD_NAME_ALL = "ALL";
var METHOD_NAME_ALL_LOWERCASE = "all";
var METHODS = ["get", "post", "put", "delete", "options", "patch"];
var MESSAGE_MATCHER_IS_ALREADY_BUILT = "Can not add a route since the matcher is already built.";
var UnsupportedPathError = class extends Error {
};

// node_modules/hono/dist/hono-base.js
var COMPOSED_HANDLER = Symbol("composedHandler");
var notFoundHandler = (c) => {
  return c.text("404 Not Found", 404);
};
var errorHandler = (err, c) => {
  if ("getResponse" in err) {
    return err.getResponse();
  }
  console.error(err);
  return c.text("Internal Server Error", 500);
};
var Hono = class {
  get;
  post;
  put;
  delete;
  options;
  patch;
  all;
  on;
  use;
  router;
  getPath;
  _basePath = "/";
  #path = "/";
  routes = [];
  constructor(options = {}) {
    const allMethods = [...METHODS, METHOD_NAME_ALL_LOWERCASE];
    allMethods.forEach((method) => {
      this[method] = (args1, ...args) => {
        if (typeof args1 === "string") {
          this.#path = args1;
        } else {
          this.#addRoute(method, this.#path, args1);
        }
        args.forEach((handler) => {
          this.#addRoute(method, this.#path, handler);
        });
        return this;
      };
    });
    this.on = (method, path, ...handlers) => {
      for (const p of [path].flat()) {
        this.#path = p;
        for (const m of [method].flat()) {
          handlers.map((handler) => {
            this.#addRoute(m.toUpperCase(), this.#path, handler);
          });
        }
      }
      return this;
    };
    this.use = (arg1, ...handlers) => {
      if (typeof arg1 === "string") {
        this.#path = arg1;
      } else {
        this.#path = "*";
        handlers.unshift(arg1);
      }
      handlers.forEach((handler) => {
        this.#addRoute(METHOD_NAME_ALL, this.#path, handler);
      });
      return this;
    };
    const strict = options.strict ?? true;
    delete options.strict;
    Object.assign(this, options);
    this.getPath = strict ? options.getPath ?? getPath : getPathNoStrict;
  }
  #clone() {
    const clone2 = new Hono({
      router: this.router,
      getPath: this.getPath
    });
    clone2.routes = this.routes;
    return clone2;
  }
  #notFoundHandler = notFoundHandler;
  errorHandler = errorHandler;
  route(path, app2) {
    const subApp = this.basePath(path);
    app2.routes.map((r) => {
      let handler;
      if (app2.errorHandler === errorHandler) {
        handler = r.handler;
      } else {
        handler = async (c, next) => (await compose([], app2.errorHandler)(c, () => r.handler(c, next))).res;
        handler[COMPOSED_HANDLER] = r.handler;
      }
      subApp.#addRoute(r.method, r.path, handler);
    });
    return this;
  }
  basePath(path) {
    const subApp = this.#clone();
    subApp._basePath = mergePath(this._basePath, path);
    return subApp;
  }
  onError = (handler) => {
    this.errorHandler = handler;
    return this;
  };
  notFound = (handler) => {
    this.#notFoundHandler = handler;
    return this;
  };
  mount(path, applicationHandler, options) {
    let replaceRequest;
    let optionHandler;
    if (options) {
      if (typeof options === "function") {
        optionHandler = options;
      } else {
        optionHandler = options.optionHandler;
        replaceRequest = options.replaceRequest;
      }
    }
    const getOptions = optionHandler ? (c) => {
      const options2 = optionHandler(c);
      return Array.isArray(options2) ? options2 : [options2];
    } : (c) => {
      let executionContext = void 0;
      try {
        executionContext = c.executionCtx;
      } catch {
      }
      return [c.env, executionContext];
    };
    replaceRequest ||= (() => {
      const mergedPath = mergePath(this._basePath, path);
      const pathPrefixLength = mergedPath === "/" ? 0 : mergedPath.length;
      return (request) => {
        const url = new URL(request.url);
        url.pathname = url.pathname.slice(pathPrefixLength) || "/";
        return new Request(url, request);
      };
    })();
    const handler = async (c, next) => {
      const res = await applicationHandler(replaceRequest(c.req.raw), ...getOptions(c));
      if (res) {
        return res;
      }
      await next();
    };
    this.#addRoute(METHOD_NAME_ALL, mergePath(path, "*"), handler);
    return this;
  }
  #addRoute(method, path, handler) {
    method = method.toUpperCase();
    path = mergePath(this._basePath, path);
    const r = { path, method, handler };
    this.router.add(method, path, [handler, r]);
    this.routes.push(r);
  }
  #handleError(err, c) {
    if (err instanceof Error) {
      return this.errorHandler(err, c);
    }
    throw err;
  }
  #dispatch(request, executionCtx, env, method) {
    if (method === "HEAD") {
      return (async () => new Response(null, await this.#dispatch(request, executionCtx, env, "GET")))();
    }
    const path = this.getPath(request, { env });
    const matchResult = this.router.match(method, path);
    const c = new Context(request, {
      path,
      matchResult,
      env,
      executionCtx,
      notFoundHandler: this.#notFoundHandler
    });
    if (matchResult[0].length === 1) {
      let res;
      try {
        res = matchResult[0][0][0][0](c, async () => {
          c.res = await this.#notFoundHandler(c);
        });
      } catch (err) {
        return this.#handleError(err, c);
      }
      return res instanceof Promise ? res.then(
        (resolved) => resolved || (c.finalized ? c.res : this.#notFoundHandler(c))
      ).catch((err) => this.#handleError(err, c)) : res ?? this.#notFoundHandler(c);
    }
    const composed = compose(matchResult[0], this.errorHandler, this.#notFoundHandler);
    return (async () => {
      try {
        const context = await composed(c);
        if (!context.finalized) {
          throw new Error(
            "Context is not finalized. Did you forget to return a Response object or `await next()`?"
          );
        }
        return context.res;
      } catch (err) {
        return this.#handleError(err, c);
      }
    })();
  }
  fetch = (request, ...rest) => {
    return this.#dispatch(request, rest[1], rest[0], request.method);
  };
  request = (input, requestInit, Env, executionCtx) => {
    if (input instanceof Request) {
      return this.fetch(requestInit ? new Request(input, requestInit) : input, Env, executionCtx);
    }
    input = input.toString();
    return this.fetch(
      new Request(
        /^https?:\/\//.test(input) ? input : `http://localhost${mergePath("/", input)}`,
        requestInit
      ),
      Env,
      executionCtx
    );
  };
  fire = () => {
    addEventListener("fetch", (event) => {
      event.respondWith(this.#dispatch(event.request, event, void 0, event.request.method));
    });
  };
};

// node_modules/hono/dist/router/reg-exp-router/node.js
var LABEL_REG_EXP_STR = "[^/]+";
var ONLY_WILDCARD_REG_EXP_STR = ".*";
var TAIL_WILDCARD_REG_EXP_STR = "(?:|/.*)";
var PATH_ERROR = Symbol();
var regExpMetaChars = new Set(".\\+*[^]$()");
function compareKey(a, b2) {
  if (a.length === 1) {
    return b2.length === 1 ? a < b2 ? -1 : 1 : -1;
  }
  if (b2.length === 1) {
    return 1;
  }
  if (a === ONLY_WILDCARD_REG_EXP_STR || a === TAIL_WILDCARD_REG_EXP_STR) {
    return 1;
  } else if (b2 === ONLY_WILDCARD_REG_EXP_STR || b2 === TAIL_WILDCARD_REG_EXP_STR) {
    return -1;
  }
  if (a === LABEL_REG_EXP_STR) {
    return 1;
  } else if (b2 === LABEL_REG_EXP_STR) {
    return -1;
  }
  return a.length === b2.length ? a < b2 ? -1 : 1 : b2.length - a.length;
}
var Node = class {
  #index;
  #varIndex;
  #children = /* @__PURE__ */ Object.create(null);
  insert(tokens, index, paramMap, context, pathErrorCheckOnly) {
    if (tokens.length === 0) {
      if (this.#index !== void 0) {
        throw PATH_ERROR;
      }
      if (pathErrorCheckOnly) {
        return;
      }
      this.#index = index;
      return;
    }
    const [token, ...restTokens] = tokens;
    const pattern = token === "*" ? restTokens.length === 0 ? ["", "", ONLY_WILDCARD_REG_EXP_STR] : ["", "", LABEL_REG_EXP_STR] : token === "/*" ? ["", "", TAIL_WILDCARD_REG_EXP_STR] : token.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
    let node;
    if (pattern) {
      const name = pattern[1];
      let regexpStr = pattern[2] || LABEL_REG_EXP_STR;
      if (name && pattern[2]) {
        regexpStr = regexpStr.replace(/^\((?!\?:)(?=[^)]+\)$)/, "(?:");
        if (/\((?!\?:)/.test(regexpStr)) {
          throw PATH_ERROR;
        }
      }
      node = this.#children[regexpStr];
      if (!node) {
        if (Object.keys(this.#children).some(
          (k) => k !== ONLY_WILDCARD_REG_EXP_STR && k !== TAIL_WILDCARD_REG_EXP_STR
        )) {
          throw PATH_ERROR;
        }
        if (pathErrorCheckOnly) {
          return;
        }
        node = this.#children[regexpStr] = new Node();
        if (name !== "") {
          node.#varIndex = context.varIndex++;
        }
      }
      if (!pathErrorCheckOnly && name !== "") {
        paramMap.push([name, node.#varIndex]);
      }
    } else {
      node = this.#children[token];
      if (!node) {
        if (Object.keys(this.#children).some(
          (k) => k.length > 1 && k !== ONLY_WILDCARD_REG_EXP_STR && k !== TAIL_WILDCARD_REG_EXP_STR
        )) {
          throw PATH_ERROR;
        }
        if (pathErrorCheckOnly) {
          return;
        }
        node = this.#children[token] = new Node();
      }
    }
    node.insert(restTokens, index, paramMap, context, pathErrorCheckOnly);
  }
  buildRegExpStr() {
    const childKeys = Object.keys(this.#children).sort(compareKey);
    const strList = childKeys.map((k) => {
      const c = this.#children[k];
      return (typeof c.#varIndex === "number" ? `(${k})@${c.#varIndex}` : regExpMetaChars.has(k) ? `\\${k}` : k) + c.buildRegExpStr();
    });
    if (typeof this.#index === "number") {
      strList.unshift(`#${this.#index}`);
    }
    if (strList.length === 0) {
      return "";
    }
    if (strList.length === 1) {
      return strList[0];
    }
    return "(?:" + strList.join("|") + ")";
  }
};

// node_modules/hono/dist/router/reg-exp-router/trie.js
var Trie = class {
  #context = { varIndex: 0 };
  #root = new Node();
  insert(path, index, pathErrorCheckOnly) {
    const paramAssoc = [];
    const groups = [];
    for (let i = 0; ; ) {
      let replaced = false;
      path = path.replace(/\{[^}]+\}/g, (m) => {
        const mark = `@\\${i}`;
        groups[i] = [mark, m];
        i++;
        replaced = true;
        return mark;
      });
      if (!replaced) {
        break;
      }
    }
    const tokens = path.match(/(?::[^\/]+)|(?:\/\*$)|./g) || [];
    for (let i = groups.length - 1; i >= 0; i--) {
      const [mark] = groups[i];
      for (let j = tokens.length - 1; j >= 0; j--) {
        if (tokens[j].indexOf(mark) !== -1) {
          tokens[j] = tokens[j].replace(mark, groups[i][1]);
          break;
        }
      }
    }
    this.#root.insert(tokens, index, paramAssoc, this.#context, pathErrorCheckOnly);
    return paramAssoc;
  }
  buildRegExp() {
    let regexp = this.#root.buildRegExpStr();
    if (regexp === "") {
      return [/^$/, [], []];
    }
    let captureIndex = 0;
    const indexReplacementMap = [];
    const paramReplacementMap = [];
    regexp = regexp.replace(/#(\d+)|@(\d+)|\.\*\$/g, (_, handlerIndex, paramIndex) => {
      if (handlerIndex !== void 0) {
        indexReplacementMap[++captureIndex] = Number(handlerIndex);
        return "$()";
      }
      if (paramIndex !== void 0) {
        paramReplacementMap[Number(paramIndex)] = ++captureIndex;
        return "";
      }
      return "";
    });
    return [new RegExp(`^${regexp}`), indexReplacementMap, paramReplacementMap];
  }
};

// node_modules/hono/dist/router/reg-exp-router/router.js
var emptyParam = [];
var nullMatcher = [/^$/, [], /* @__PURE__ */ Object.create(null)];
var wildcardRegExpCache = /* @__PURE__ */ Object.create(null);
function buildWildcardRegExp(path) {
  return wildcardRegExpCache[path] ??= new RegExp(
    path === "*" ? "" : `^${path.replace(
      /\/\*$|([.\\+*[^\]$()])/g,
      (_, metaChar) => metaChar ? `\\${metaChar}` : "(?:|/.*)"
    )}$`
  );
}
function clearWildcardRegExpCache() {
  wildcardRegExpCache = /* @__PURE__ */ Object.create(null);
}
function buildMatcherFromPreprocessedRoutes(routes) {
  const trie = new Trie();
  const handlerData = [];
  if (routes.length === 0) {
    return nullMatcher;
  }
  const routesWithStaticPathFlag = routes.map(
    (route) => [!/\*|\/:/.test(route[0]), ...route]
  ).sort(
    ([isStaticA, pathA], [isStaticB, pathB]) => isStaticA ? 1 : isStaticB ? -1 : pathA.length - pathB.length
  );
  const staticMap = /* @__PURE__ */ Object.create(null);
  for (let i = 0, j = -1, len = routesWithStaticPathFlag.length; i < len; i++) {
    const [pathErrorCheckOnly, path, handlers] = routesWithStaticPathFlag[i];
    if (pathErrorCheckOnly) {
      staticMap[path] = [handlers.map(([h]) => [h, /* @__PURE__ */ Object.create(null)]), emptyParam];
    } else {
      j++;
    }
    let paramAssoc;
    try {
      paramAssoc = trie.insert(path, j, pathErrorCheckOnly);
    } catch (e) {
      throw e === PATH_ERROR ? new UnsupportedPathError(path) : e;
    }
    if (pathErrorCheckOnly) {
      continue;
    }
    handlerData[j] = handlers.map(([h, paramCount]) => {
      const paramIndexMap = /* @__PURE__ */ Object.create(null);
      paramCount -= 1;
      for (; paramCount >= 0; paramCount--) {
        const [key, value] = paramAssoc[paramCount];
        paramIndexMap[key] = value;
      }
      return [h, paramIndexMap];
    });
  }
  const [regexp, indexReplacementMap, paramReplacementMap] = trie.buildRegExp();
  for (let i = 0, len = handlerData.length; i < len; i++) {
    for (let j = 0, len2 = handlerData[i].length; j < len2; j++) {
      const map = handlerData[i][j]?.[1];
      if (!map) {
        continue;
      }
      const keys = Object.keys(map);
      for (let k = 0, len3 = keys.length; k < len3; k++) {
        map[keys[k]] = paramReplacementMap[map[keys[k]]];
      }
    }
  }
  const handlerMap = [];
  for (const i in indexReplacementMap) {
    handlerMap[i] = handlerData[indexReplacementMap[i]];
  }
  return [regexp, handlerMap, staticMap];
}
function findMiddleware(middleware, path) {
  if (!middleware) {
    return void 0;
  }
  for (const k of Object.keys(middleware).sort((a, b2) => b2.length - a.length)) {
    if (buildWildcardRegExp(k).test(path)) {
      return [...middleware[k]];
    }
  }
  return void 0;
}
var RegExpRouter = class {
  name = "RegExpRouter";
  #middleware;
  #routes;
  constructor() {
    this.#middleware = { [METHOD_NAME_ALL]: /* @__PURE__ */ Object.create(null) };
    this.#routes = { [METHOD_NAME_ALL]: /* @__PURE__ */ Object.create(null) };
  }
  add(method, path, handler) {
    const middleware = this.#middleware;
    const routes = this.#routes;
    if (!middleware || !routes) {
      throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    }
    if (!middleware[method]) {
      ;
      [middleware, routes].forEach((handlerMap) => {
        handlerMap[method] = /* @__PURE__ */ Object.create(null);
        Object.keys(handlerMap[METHOD_NAME_ALL]).forEach((p) => {
          handlerMap[method][p] = [...handlerMap[METHOD_NAME_ALL][p]];
        });
      });
    }
    if (path === "/*") {
      path = "*";
    }
    const paramCount = (path.match(/\/:/g) || []).length;
    if (/\*$/.test(path)) {
      const re = buildWildcardRegExp(path);
      if (method === METHOD_NAME_ALL) {
        Object.keys(middleware).forEach((m) => {
          middleware[m][path] ||= findMiddleware(middleware[m], path) || findMiddleware(middleware[METHOD_NAME_ALL], path) || [];
        });
      } else {
        middleware[method][path] ||= findMiddleware(middleware[method], path) || findMiddleware(middleware[METHOD_NAME_ALL], path) || [];
      }
      Object.keys(middleware).forEach((m) => {
        if (method === METHOD_NAME_ALL || method === m) {
          Object.keys(middleware[m]).forEach((p) => {
            re.test(p) && middleware[m][p].push([handler, paramCount]);
          });
        }
      });
      Object.keys(routes).forEach((m) => {
        if (method === METHOD_NAME_ALL || method === m) {
          Object.keys(routes[m]).forEach(
            (p) => re.test(p) && routes[m][p].push([handler, paramCount])
          );
        }
      });
      return;
    }
    const paths = checkOptionalParameter(path) || [path];
    for (let i = 0, len = paths.length; i < len; i++) {
      const path2 = paths[i];
      Object.keys(routes).forEach((m) => {
        if (method === METHOD_NAME_ALL || method === m) {
          routes[m][path2] ||= [
            ...findMiddleware(middleware[m], path2) || findMiddleware(middleware[METHOD_NAME_ALL], path2) || []
          ];
          routes[m][path2].push([handler, paramCount - len + i + 1]);
        }
      });
    }
  }
  match(method, path) {
    clearWildcardRegExpCache();
    const matchers = this.#buildAllMatchers();
    this.match = (method2, path2) => {
      const matcher = matchers[method2] || matchers[METHOD_NAME_ALL];
      const staticMatch = matcher[2][path2];
      if (staticMatch) {
        return staticMatch;
      }
      const match = path2.match(matcher[0]);
      if (!match) {
        return [[], emptyParam];
      }
      const index = match.indexOf("", 1);
      return [matcher[1][index], match];
    };
    return this.match(method, path);
  }
  #buildAllMatchers() {
    const matchers = /* @__PURE__ */ Object.create(null);
    Object.keys(this.#routes).concat(Object.keys(this.#middleware)).forEach((method) => {
      matchers[method] ||= this.#buildMatcher(method);
    });
    this.#middleware = this.#routes = void 0;
    return matchers;
  }
  #buildMatcher(method) {
    const routes = [];
    let hasOwnRoute = method === METHOD_NAME_ALL;
    [this.#middleware, this.#routes].forEach((r) => {
      const ownRoute = r[method] ? Object.keys(r[method]).map((path) => [path, r[method][path]]) : [];
      if (ownRoute.length !== 0) {
        hasOwnRoute ||= true;
        routes.push(...ownRoute);
      } else if (method !== METHOD_NAME_ALL) {
        routes.push(
          ...Object.keys(r[METHOD_NAME_ALL]).map((path) => [path, r[METHOD_NAME_ALL][path]])
        );
      }
    });
    if (!hasOwnRoute) {
      return null;
    } else {
      return buildMatcherFromPreprocessedRoutes(routes);
    }
  }
};

// node_modules/hono/dist/router/smart-router/router.js
var SmartRouter = class {
  name = "SmartRouter";
  #routers = [];
  #routes = [];
  constructor(init) {
    this.#routers = init.routers;
  }
  add(method, path, handler) {
    if (!this.#routes) {
      throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    }
    this.#routes.push([method, path, handler]);
  }
  match(method, path) {
    if (!this.#routes) {
      throw new Error("Fatal error");
    }
    const routers = this.#routers;
    const routes = this.#routes;
    const len = routers.length;
    let i = 0;
    let res;
    for (; i < len; i++) {
      const router = routers[i];
      try {
        for (let i2 = 0, len2 = routes.length; i2 < len2; i2++) {
          router.add(...routes[i2]);
        }
        res = router.match(method, path);
      } catch (e) {
        if (e instanceof UnsupportedPathError) {
          continue;
        }
        throw e;
      }
      this.match = router.match.bind(router);
      this.#routers = [router];
      this.#routes = void 0;
      break;
    }
    if (i === len) {
      throw new Error("Fatal error");
    }
    this.name = `SmartRouter + ${this.activeRouter.name}`;
    return res;
  }
  get activeRouter() {
    if (this.#routes || this.#routers.length !== 1) {
      throw new Error("No active router has been determined yet.");
    }
    return this.#routers[0];
  }
};

// node_modules/hono/dist/router/trie-router/node.js
var emptyParams = /* @__PURE__ */ Object.create(null);
var Node2 = class {
  #methods;
  #children;
  #patterns;
  #order = 0;
  #params = emptyParams;
  constructor(method, handler, children) {
    this.#children = children || /* @__PURE__ */ Object.create(null);
    this.#methods = [];
    if (method && handler) {
      const m = /* @__PURE__ */ Object.create(null);
      m[method] = { handler, possibleKeys: [], score: 0 };
      this.#methods = [m];
    }
    this.#patterns = [];
  }
  insert(method, path, handler) {
    this.#order = ++this.#order;
    let curNode = this;
    const parts = splitRoutingPath(path);
    const possibleKeys = [];
    for (let i = 0, len = parts.length; i < len; i++) {
      const p = parts[i];
      if (Object.keys(curNode.#children).includes(p)) {
        curNode = curNode.#children[p];
        const pattern2 = getPattern(p);
        if (pattern2) {
          possibleKeys.push(pattern2[1]);
        }
        continue;
      }
      curNode.#children[p] = new Node2();
      const pattern = getPattern(p);
      if (pattern) {
        curNode.#patterns.push(pattern);
        possibleKeys.push(pattern[1]);
      }
      curNode = curNode.#children[p];
    }
    const m = /* @__PURE__ */ Object.create(null);
    const handlerSet = {
      handler,
      possibleKeys: possibleKeys.filter((v2, i, a) => a.indexOf(v2) === i),
      score: this.#order
    };
    m[method] = handlerSet;
    curNode.#methods.push(m);
    return curNode;
  }
  #getHandlerSets(node, method, nodeParams, params) {
    const handlerSets = [];
    for (let i = 0, len = node.#methods.length; i < len; i++) {
      const m = node.#methods[i];
      const handlerSet = m[method] || m[METHOD_NAME_ALL];
      const processedSet = {};
      if (handlerSet !== void 0) {
        handlerSet.params = /* @__PURE__ */ Object.create(null);
        handlerSets.push(handlerSet);
        if (nodeParams !== emptyParams || params && params !== emptyParams) {
          for (let i2 = 0, len2 = handlerSet.possibleKeys.length; i2 < len2; i2++) {
            const key = handlerSet.possibleKeys[i2];
            const processed = processedSet[handlerSet.score];
            handlerSet.params[key] = params?.[key] && !processed ? params[key] : nodeParams[key] ?? params?.[key];
            processedSet[handlerSet.score] = true;
          }
        }
      }
    }
    return handlerSets;
  }
  search(method, path) {
    const handlerSets = [];
    this.#params = emptyParams;
    const curNode = this;
    let curNodes = [curNode];
    const parts = splitPath(path);
    for (let i = 0, len = parts.length; i < len; i++) {
      const part = parts[i];
      const isLast = i === len - 1;
      const tempNodes = [];
      for (let j = 0, len2 = curNodes.length; j < len2; j++) {
        const node = curNodes[j];
        const nextNode = node.#children[part];
        if (nextNode) {
          nextNode.#params = node.#params;
          if (isLast) {
            if (nextNode.#children["*"]) {
              handlerSets.push(
                ...this.#getHandlerSets(nextNode.#children["*"], method, node.#params)
              );
            }
            handlerSets.push(...this.#getHandlerSets(nextNode, method, node.#params));
          } else {
            tempNodes.push(nextNode);
          }
        }
        for (let k = 0, len3 = node.#patterns.length; k < len3; k++) {
          const pattern = node.#patterns[k];
          const params = node.#params === emptyParams ? {} : { ...node.#params };
          if (pattern === "*") {
            const astNode = node.#children["*"];
            if (astNode) {
              handlerSets.push(...this.#getHandlerSets(astNode, method, node.#params));
              tempNodes.push(astNode);
            }
            continue;
          }
          if (part === "") {
            continue;
          }
          const [key, name, matcher] = pattern;
          const child = node.#children[key];
          const restPathString = parts.slice(i).join("/");
          if (matcher instanceof RegExp && matcher.test(restPathString)) {
            params[name] = restPathString;
            handlerSets.push(...this.#getHandlerSets(child, method, node.#params, params));
            continue;
          }
          if (matcher === true || matcher.test(part)) {
            params[name] = part;
            if (isLast) {
              handlerSets.push(...this.#getHandlerSets(child, method, params, node.#params));
              if (child.#children["*"]) {
                handlerSets.push(
                  ...this.#getHandlerSets(child.#children["*"], method, params, node.#params)
                );
              }
            } else {
              child.#params = params;
              tempNodes.push(child);
            }
          }
        }
      }
      curNodes = tempNodes;
    }
    if (handlerSets.length > 1) {
      handlerSets.sort((a, b2) => {
        return a.score - b2.score;
      });
    }
    return [handlerSets.map(({ handler, params }) => [handler, params])];
  }
};

// node_modules/hono/dist/router/trie-router/router.js
var TrieRouter = class {
  name = "TrieRouter";
  #node;
  constructor() {
    this.#node = new Node2();
  }
  add(method, path, handler) {
    const results = checkOptionalParameter(path);
    if (results) {
      for (let i = 0, len = results.length; i < len; i++) {
        this.#node.insert(method, results[i], handler);
      }
      return;
    }
    this.#node.insert(method, path, handler);
  }
  match(method, path) {
    return this.#node.search(method, path);
  }
};

// node_modules/hono/dist/hono.js
var Hono2 = class extends Hono {
  constructor(options = {}) {
    super(options);
    this.router = options.router ?? new SmartRouter({
      routers: [new RegExpRouter(), new TrieRouter()]
    });
  }
};

// src/lib/http.js
var HttpError = class extends Error {
  constructor(status, message2, code = "ERROR", fields = void 0) {
    super(message2);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
};
var badRequest = (message2, fields) => new HttpError(400, message2, "VALIDATION_ERROR", fields);
var unauthorized = (message2 = "Connexion requise.") => new HttpError(401, message2, "UNAUTHENTICATED");
var forbidden = (message2 = "Acc\xE8s refus\xE9.") => new HttpError(403, message2, "FORBIDDEN");
var notFound = (message2 = "Ressource introuvable.") => new HttpError(404, message2, "NOT_FOUND");
var conflict = (message2, code = "CONFLICT") => new HttpError(409, message2, code);
function errorResponse(err, c) {
  if (err instanceof HttpError) {
    const body = { ok: false, error: err.message, code: err.code };
    if (err.fields) body.fields = err.fields;
    return c.json(body, err.status);
  }
  if (err && typeof err.code === "string" && /^23\d{3}$/.test(err.code)) {
    return c.json({ ok: false, error: "Conflit avec des donn\xE9es existantes.", code: "CONSTRAINT" }, 409);
  }
  console.error(`[erreur] ${c.req.method} ${new URL(c.req.url).pathname} :`, err && err.message);
  return c.json({ ok: false, error: "Erreur interne du serveur.", code: "INTERNAL" }, 500);
}
async function readJson(c) {
  const type = c.req.header("content-type") || "";
  if (!type.includes("application/json")) return {};
  const text = await c.req.text();
  if (!text) return {};
  if (text.length > 1e5) throw new HttpError(413, "Requ\xEAte trop volumineuse.", "PAYLOAD_TOO_LARGE");
  try {
    const v2 = JSON.parse(text);
    return v2 && typeof v2 === "object" ? v2 : {};
  } catch {
    throw new HttpError(400, "Corps JSON invalide.", "INVALID_JSON");
  }
}

// node_modules/hono/dist/utils/cookie.js
var validCookieNameRegEx = /^[\w!#$%&'*.^`|~+-]+$/;
var validCookieValueRegEx = /^[ !#-:<-[\]-~]*$/;
var parse = (cookie, name) => {
  if (name && cookie.indexOf(name) === -1) {
    return {};
  }
  const pairs = cookie.trim().split(";");
  const parsedCookie = {};
  for (let pairStr of pairs) {
    pairStr = pairStr.trim();
    const valueStartPos = pairStr.indexOf("=");
    if (valueStartPos === -1) {
      continue;
    }
    const cookieName = pairStr.substring(0, valueStartPos).trim();
    if (name && name !== cookieName || !validCookieNameRegEx.test(cookieName)) {
      continue;
    }
    let cookieValue = pairStr.substring(valueStartPos + 1).trim();
    if (cookieValue.startsWith('"') && cookieValue.endsWith('"')) {
      cookieValue = cookieValue.slice(1, -1);
    }
    if (validCookieValueRegEx.test(cookieValue)) {
      parsedCookie[cookieName] = decodeURIComponent_(cookieValue);
      if (name) {
        break;
      }
    }
  }
  return parsedCookie;
};
var _serialize = (name, value, opt = {}) => {
  let cookie = `${name}=${value}`;
  if (name.startsWith("__Secure-") && !opt.secure) {
    throw new Error("__Secure- Cookie must have Secure attributes");
  }
  if (name.startsWith("__Host-")) {
    if (!opt.secure) {
      throw new Error("__Host- Cookie must have Secure attributes");
    }
    if (opt.path !== "/") {
      throw new Error('__Host- Cookie must have Path attributes with "/"');
    }
    if (opt.domain) {
      throw new Error("__Host- Cookie must not have Domain attributes");
    }
  }
  if (opt && typeof opt.maxAge === "number" && opt.maxAge >= 0) {
    if (opt.maxAge > 3456e4) {
      throw new Error(
        "Cookies Max-Age SHOULD NOT be greater than 400 days (34560000 seconds) in duration."
      );
    }
    cookie += `; Max-Age=${opt.maxAge | 0}`;
  }
  if (opt.domain && opt.prefix !== "host") {
    cookie += `; Domain=${opt.domain}`;
  }
  if (opt.path) {
    cookie += `; Path=${opt.path}`;
  }
  if (opt.expires) {
    if (opt.expires.getTime() - Date.now() > 3456e7) {
      throw new Error(
        "Cookies Expires SHOULD NOT be greater than 400 days (34560000 seconds) in the future."
      );
    }
    cookie += `; Expires=${opt.expires.toUTCString()}`;
  }
  if (opt.httpOnly) {
    cookie += "; HttpOnly";
  }
  if (opt.secure) {
    cookie += "; Secure";
  }
  if (opt.sameSite) {
    cookie += `; SameSite=${opt.sameSite.charAt(0).toUpperCase() + opt.sameSite.slice(1)}`;
  }
  if (opt.partitioned) {
    if (!opt.secure) {
      throw new Error("Partitioned Cookie must have Secure attributes");
    }
    cookie += "; Partitioned";
  }
  return cookie;
};
var serialize = (name, value, opt) => {
  value = encodeURIComponent(value);
  return _serialize(name, value, opt);
};

// node_modules/hono/dist/helper/cookie/index.js
var getCookie = (c, key, prefix) => {
  const cookie = c.req.raw.headers.get("Cookie");
  if (typeof key === "string") {
    if (!cookie) {
      return void 0;
    }
    let finalKey = key;
    if (prefix === "secure") {
      finalKey = "__Secure-" + key;
    } else if (prefix === "host") {
      finalKey = "__Host-" + key;
    }
    const obj2 = parse(cookie, finalKey);
    return obj2[finalKey];
  }
  if (!cookie) {
    return {};
  }
  const obj = parse(cookie);
  return obj;
};
var setCookie = (c, name, value, opt) => {
  let cookie;
  if (opt?.prefix === "secure") {
    cookie = serialize("__Secure-" + name, value, { path: "/", ...opt, secure: true });
  } else if (opt?.prefix === "host") {
    cookie = serialize("__Host-" + name, value, {
      ...opt,
      path: "/",
      secure: true,
      domain: void 0
    });
  } else {
    cookie = serialize(name, value, { path: "/", ...opt });
  }
  c.header("Set-Cookie", cookie, { append: true });
};
var deleteCookie = (c, name, opt) => {
  const deletedCookie = getCookie(c, name);
  setCookie(c, name, "", { ...opt, maxAge: 0 });
  return deletedCookie;
};

// src/repos.js
function toPublicUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    username: u.username,
    email: u.email,
    phone: u.phone,
    name: u.name,
    firstName: u.first_name || null,
    lastName: u.last_name || null,
    avatarUrl: u.avatar_url || null,
    role: u.role,
    status: u.status,
    statusReason: u.status_reason || null,
    suspendedUntil: u.suspended_until || null,
    sellerStatus: u.seller_status,
    shopName: u.shop_name || null,
    shopDescription: u.shop_description || null,
    shopPhone: u.shop_phone || null,
    shopEmail: u.shop_email || null,
    shopLogoUrl: u.shop_logo_url || null,
    shopClosed: !!u.shop_closed,
    shopVerified: !!u.shop_verified,
    shopPreparationDays: u.shop_preparation_days ?? null,
    preferredDelivery: u.preferred_delivery || null,
    lastLoginAt: u.last_login_at || null,
    createdAt: u.created_at
  };
}
async function getProfile(db, id) {
  const [u] = await db.query("select * from profiles where id = $1", [id]);
  return u;
}
async function findByIdentifier(db, identifier) {
  const id = String(identifier || "").trim().toLowerCase();
  if (!id) return void 0;
  const [u] = await db.query("select * from profiles where lower(username) = $1 or lower(email) = $1 limit 1", [id]);
  return u;
}
var PROFILE_COLUMNS = [
  "first_name",
  "last_name",
  "avatar_url",
  "phone",
  "email",
  "preferred_delivery",
  "shop_name",
  "shop_description",
  "shop_phone",
  "shop_email",
  "shop_logo_url",
  "shop_closed",
  "shop_preparation_days",
  "shop_verified",
  "role",
  "seller_status",
  "status",
  "status_reason",
  "suspended_until"
];
async function updateProfile(db, id, fields) {
  const sets = [];
  const params = [];
  for (const key of PROFILE_COLUMNS) {
    if (Object.prototype.hasOwnProperty.call(fields, key)) {
      params.push(fields[key] === "" ? null : fields[key]);
      sets.push(`${key} = $${params.length}`);
    }
  }
  if (sets.length) {
    params.push(id);
    await db.query(`update profiles set ${sets.join(", ")}, updated_at = now() where id = $${params.length}`, params);
  }
  if ("first_name" in fields || "last_name" in fields) {
    await db.query("update profiles set name = nullif(trim(coalesce(first_name, '') || ' ' || coalesce(last_name, '')), '') where id = $1", [id]);
  }
  return getProfile(db, id);
}
function publicPreferences(p) {
  if (!p) return null;
  return {
    theme: p.theme,
    accent: p.accent,
    textSize: p.text_size,
    highContrast: !!p.high_contrast,
    reduceMotion: p.reduce_motion,
    navLabels: !!p.nav_labels,
    dateFormat: p.date_format,
    timezone: p.timezone,
    notifOrders: !!p.notif_orders,
    notifSeller: !!p.notif_seller,
    notifFavorites: !!p.notif_favorites,
    notifPromos: !!p.notif_promos,
    marketingConsentAt: p.marketing_consent_at || null,
    personalization: !!p.personalization
  };
}
async function getPreferences(db, userId) {
  await db.query("insert into user_preferences (user_id) values ($1) on conflict do nothing", [userId]);
  const [p] = await db.query("select * from user_preferences where user_id = $1", [userId]);
  return p;
}
var PREF_COLUMNS = [
  "theme",
  "accent",
  "text_size",
  "high_contrast",
  "reduce_motion",
  "nav_labels",
  "date_format",
  "timezone",
  "notif_orders",
  "notif_seller",
  "notif_favorites",
  "notif_promos",
  "personalization"
];
async function updatePreferences(db, userId, updates) {
  const current = await getPreferences(db, userId);
  const sets = [];
  const params = [];
  for (const key of PREF_COLUMNS) {
    if (Object.prototype.hasOwnProperty.call(updates, key)) {
      params.push(updates[key]);
      sets.push(`${key} = $${params.length}`);
    }
  }
  if ("notif_promos" in updates) {
    params.push(updates.notif_promos ? current.marketing_consent_at || /* @__PURE__ */ new Date() : null);
    sets.push(`marketing_consent_at = $${params.length}`);
  }
  if (sets.length) {
    params.push(userId);
    await db.query(`update user_preferences set ${sets.join(", ")}, updated_at = now() where user_id = $${params.length}`, params);
  }
  return getPreferences(db, userId);
}
async function favoriteIds(db, userId) {
  return (await db.query("select product_id from favorites where user_id = $1 order by id desc", [userId])).map((r) => r.product_id);
}
var PUBLIC_FILTER = `p.status = 'active' and (p.seller_id is null or exists (
  select 1 from profiles s where s.id = p.seller_id and s.status = 'active' and s.role in ('seller', 'admin') and s.seller_status = 'approved' and not s.shop_closed))`;
var SELECT = `select p.*, u.shop_name as seller_shop, u.username as seller_username, u.shop_verified as seller_verified
  from products p left join profiles u on u.id = p.seller_id`;
async function withImages(db, rows) {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const imgs = await db.query(
    // Tableau transmis sous forme litterale '{1,2,3}' : identique avec tous les pilotes PostgreSQL.
    `select id, product_id, url from product_images where product_id = any($1::int[]) order by position, id`,
    [`{${ids.join(",")}}`]
  );
  const map = {};
  imgs.forEach((i) => {
    (map[i.product_id] = map[i.product_id] || []).push({ id: i.id, url: i.url });
  });
  return rows.map((r) => {
    const { seller_shop, seller_username, seller_verified, ...p } = r;
    return {
      ...p,
      is_promo: p.is_promo ? 1 : 0,
      in_stock: p.stock > 0 ? 1 : 0,
      images: map[r.id] || (r.image_url ? [{ id: null, url: r.image_url }] : []),
      seller: r.seller_id ? { id: r.seller_id, shopName: seller_shop || seller_username, verified: !!seller_verified } : null
    };
  });
}
var publicProducts = async (db, extra = "", params = []) => withImages(db, await db.query(`${SELECT} where ${PUBLIC_FILTER} ${extra} order by p.id`, params));
async function publicProduct(db, id) {
  return (await withImages(db, await db.query(`${SELECT} where ${PUBLIC_FILTER} and p.id = $1`, [id])))[0];
}
async function productById(db, id) {
  return (await withImages(db, await db.query(`${SELECT} where p.id = $1`, [id])))[0];
}
async function productsBySeller(db, sellerId) {
  return withImages(db, await db.query(`${SELECT} where p.seller_id = $1 and p.status <> 'removed' order by p.id desc`, [sellerId]));
}
var PRODUCT_COLUMNS = [
  "title",
  "category",
  "subcategory",
  "brand",
  "price",
  "old_price",
  "is_promo",
  "stock",
  "description",
  "image_url",
  "weight",
  "length",
  "width",
  "height",
  "status"
];
async function createProduct(db, data, sellerId = null, vendor = "Asriel Paradise") {
  const [r] = await db.query(
    `insert into products (title, category, subcategory, brand, vendor, price, old_price, is_promo, stock, description,
       image_url, weight, length, width, height, status, seller_id)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17) returning id`,
    [
      data.title,
      data.category,
      data.subcategory || "ordinary",
      data.brand || null,
      vendor,
      data.price,
      data.old_price ?? null,
      !!data.is_promo,
      data.stock ?? 0,
      data.description || null,
      data.image_url || null,
      data.weight || 0,
      data.length || 0,
      data.width || 0,
      data.height || 0,
      data.status || "active",
      sellerId
    ]
  );
  if (data.image_url) await db.query("insert into product_images (product_id, url, position) values ($1, $2, 0)", [r.id, data.image_url]);
  return productById(db, r.id);
}
async function updateProduct(db, id, data) {
  const sets = [];
  const params = [];
  for (const key of PRODUCT_COLUMNS) {
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      params.push(key === "is_promo" ? !!data[key] : data[key]);
      sets.push(`${key} = $${params.length}`);
    }
  }
  if (sets.length) {
    params.push(id);
    await db.query(`update products set ${sets.join(", ")}, updated_at = now() where id = $${params.length}`, params);
  }
  if (Object.prototype.hasOwnProperty.call(data, "image_url") && data.image_url) {
    const [has] = await db.query("select 1 from product_images where product_id = $1 and url = $2", [id, data.image_url]);
    if (!has) {
      await db.query("insert into product_images (product_id, url, position) values ($1, $2, -1)", [id, data.image_url]);
    }
  }
  return productById(db, id);
}
async function syncMainImage(db, productId) {
  const [first] = await db.query("select url from product_images where product_id = $1 order by position, id limit 1", [productId]);
  await db.query("update products set image_url = $1, updated_at = now() where id = $2", [first ? first.url : null, productId]);
}
async function categoryExists(db, slug) {
  const [r] = await db.query("select 1 from categories where slug = $1 and active", [slug]);
  return !!r;
}
async function listCategories(db, { includeInactive = false } = {}) {
  return db.query(
    `select c.*, (select count(*)::int from products p where p.category = c.slug and p.status = 'active') as product_count
     from categories c ${includeInactive ? "" : "where c.active"} order by c.position, c.name`
  );
}

// src/middleware.js
var AT = "ap_at";
var RT = "ap_rt";
var cookieOpts = (env, maxAge) => ({
  path: "/",
  httpOnly: true,
  sameSite: "Lax",
  secure: env.COOKIE_SECURE !== "false",
  maxAge
});
function setSessionCookies(c, session) {
  setCookie(c, AT, session.accessToken, cookieOpts(c.env, Math.max(60, session.expiresIn)));
  setCookie(c, RT, session.refreshToken, cookieOpts(c.env, 60 * 60 * 24 * 30));
}
function clearSessionCookies(c) {
  deleteCookie(c, AT, cookieOpts(c.env, 0));
  deleteCookie(c, RT, cookieOpts(c.env, 0));
}
async function loadSession(c, next) {
  c.set("user", null);
  c.set("blocked", null);
  const at = getCookie(c, AT);
  const rt = getCookie(c, RT);
  if (!at && !rt) return next();
  const auth2 = c.get("auth")();
  let token = at;
  let claims = await auth2.verify(token);
  if (!claims && rt) {
    try {
      const { session } = await auth2.refresh(rt);
      setSessionCookies(c, session);
      token = session.accessToken;
      claims = await auth2.verify(token);
    } catch {
      claims = null;
    }
  }
  if (!claims || !claims.sub) {
    clearSessionCookies(c);
    return next();
  }
  const db = c.get("db");
  const [alive] = await db.query("select 1 from auth.sessions where id = $1 and user_id = $2", [claims.session_id || null, claims.sub]);
  let user = alive ? await getProfile(db, claims.sub) : null;
  if (!user) {
    clearSessionCookies(c);
    return next();
  }
  if (user.status === "suspended" && user.suspended_until && new Date(user.suspended_until) <= /* @__PURE__ */ new Date()) {
    await db.query("update profiles set status = 'active', status_reason = null, suspended_until = null where id = $1", [user.id]);
    user = await getProfile(db, user.id);
  }
  if (user.status !== "active") {
    c.set("blocked", { status: user.status, reason: user.status_reason, until: user.suspended_until });
    clearSessionCookies(c);
    return next();
  }
  c.set("user", user);
  c.set("sessionId", claims.session_id);
  c.set("accessToken", token);
  return next();
}
function blockedError(b2) {
  if (b2.status === "banned") return new HttpError(403, `Ce compte a \xE9t\xE9 banni.${b2.reason ? " Motif : " + b2.reason : ""}`, "ACCOUNT_BANNED");
  const until = b2.until ? ` jusqu\u2019au ${new Date(b2.until).toLocaleString("fr-FR", { timeZone: "Africa/Abidjan" })}` : "";
  return new HttpError(403, `Ce compte est suspendu${until}.${b2.reason ? " Motif : " + b2.reason : ""}`, "ACCOUNT_SUSPENDED");
}
var requireAuth = async (c, next) => {
  if (c.get("user")) return next();
  if (c.get("blocked")) throw blockedError(c.get("blocked"));
  throw unauthorized();
};
var requireAdmin = async (c, next) => {
  await requireAuth(c, async () => {
  });
  if (c.get("user").role !== "admin") throw forbidden("Vous n\u2019avez pas les droits n\xE9cessaires.");
  return next();
};
var requireSeller = async (c, next) => {
  await requireAuth(c, async () => {
  });
  const u = c.get("user");
  if (!["seller", "admin"].includes(u.role) || u.seller_status !== "approved") throw forbidden("Espace r\xE9serv\xE9 aux vendeurs approuv\xE9s.");
  return next();
};
async function securityHeaders(c, next) {
  await next();
  c.header("X-Content-Type-Options", "nosniff");
  c.header("X-Frame-Options", "DENY");
  c.header("Referrer-Policy", "strict-origin-when-cross-origin");
  c.header("X-XSS-Protection", "0");
  c.header("Cache-Control", "no-store, no-cache, must-revalidate, private");
}
var SAFE = /* @__PURE__ */ new Set(["GET", "HEAD", "OPTIONS"]);
async function originCheck(c, next) {
  if (SAFE.has(c.req.method)) return next();
  const fetchSite = c.req.header("sec-fetch-site");
  if (fetchSite === "cross-site") {
    throw forbidden("Origine de la requ\xEAte non autoris\xE9e.");
  }
  const self = new URL(c.req.url).origin;
  const allowed = String(c.env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim().replace(/\/$/, "")).filter(Boolean);
  if (c.env.PUBLIC_URL) allowed.push(String(c.env.PUBLIC_URL).replace(/\/$/, ""));
  const origin = c.req.header("origin");
  if (origin) {
    if (origin === self || allowed.includes(origin)) return next();
    throw forbidden("Origine de la requ\xEAte non autoris\xE9e.");
  }
  const referer = c.req.header("referer");
  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (refOrigin === self || allowed.includes(refOrigin)) return next();
      throw forbidden("Origine de la requ\xEAte non autoris\xE9e.");
    } catch {
      throw forbidden("Origine de la requ\xEAte non autoris\xE9e.");
    }
  }
  return next();
}
function getClientIp(c) {
  const nfIp = c.req.header("x-nf-client-connection-ip");
  if (nfIp && nfIp.trim()) return nfIp.trim();
  const fwd = c.req.header("x-forwarded-for");
  if (fwd && fwd.trim()) {
    const parts = fwd.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length) return parts[0];
  }
  return "local";
}
var buckets = /* @__PURE__ */ new Map();
function rateLimit({ windowMs, max, key = (c) => getClientIp(c) }) {
  return async (c, next) => {
    if (c.env.RATE_LIMIT_DISABLED === "true") return next();
    const k = `${new URL(c.req.url).pathname}:${key(c)}`;
    const now = Date.now();
    let b2 = buckets.get(k);
    if (!b2 || b2.reset <= now) {
      b2 = { count: 0, reset: now + windowMs };
      buckets.set(k, b2);
    }
    b2.count += 1;
    if (buckets.size > 5e3) {
      for (const [kk, bb] of buckets) if (bb.reset <= now) buckets.delete(kk);
    }
    if (b2.count > max) {
      c.header("Retry-After", String(Math.ceil((b2.reset - now) / 1e3)));
      throw new HttpError(429, "Trop de tentatives. R\xE9essayez plus tard.", "RATE_LIMITED");
    }
    return next();
  };
}

// src/lib/validate.js
var USERNAME_RE = /^[A-Za-z0-9_.-]{3,30}$/;
var EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;
var PHONE_RE = /^\+?[0-9 ]{8,20}$/;
function rule(check) {
  return check;
}
var v = {
  string: ({ min = 0, max = 1e3, pattern, optional = false, trim = true, label, oneOf, lower = false } = {}) => rule((value) => {
    if (value === void 0 || value === null || value === "") {
      if (optional) return { value: void 0 };
      return { error: "Champ requis." };
    }
    if (typeof value !== "string") return { error: "Doit \xEAtre un texte." };
    let s = trim ? value.trim() : value;
    if (lower) s = s.toLowerCase();
    if (s.length < min) return { error: `${min} caract\xE8res minimum.` };
    if (s.length > max) return { error: `${max} caract\xE8res maximum.` };
    if (pattern && !pattern.test(s)) return { error: label || "Format invalide." };
    if (oneOf && !oneOf.includes(s)) return { error: `Valeur non autoris\xE9e (${oneOf.join(", ")}).` };
    return { value: s };
  }),
  int: ({ min = Number.MIN_SAFE_INTEGER, max = Number.MAX_SAFE_INTEGER, optional = false } = {}) => rule((value) => {
    if (value === void 0 || value === null || value === "") {
      if (optional) return { value: void 0 };
      return { error: "Champ requis." };
    }
    const n = typeof value === "number" ? value : Number(value);
    if (!Number.isInteger(n)) return { error: "Doit \xEAtre un nombre entier." };
    if (n < min) return { error: `Minimum ${min}.` };
    if (n > max) return { error: `Maximum ${max}.` };
    return { value: n };
  }),
  number: ({ min = -Infinity, max = Infinity, optional = false } = {}) => rule((value) => {
    if (value === void 0 || value === null || value === "") {
      if (optional) return { value: void 0 };
      return { error: "Champ requis." };
    }
    const n = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(n)) return { error: "Doit \xEAtre un nombre." };
    if (n < min) return { error: `Minimum ${min}.` };
    if (n > max) return { error: `Maximum ${max}.` };
    return { value: n };
  }),
  bool: ({ optional = false } = {}) => rule((value) => {
    if (value === void 0 || value === null) {
      if (optional) return { value: void 0 };
      return { error: "Champ requis." };
    }
    if (typeof value === "boolean") return { value };
    if (value === 1 || value === 0) return { value: value === 1 };
    return { error: "Doit \xEAtre vrai ou faux." };
  }),
  url: ({ optional = false } = {}) => rule((value) => {
    if (value === void 0 || value === null || value === "") {
      if (optional) return { value: void 0 };
      return { error: "Champ requis." };
    }
    if (typeof value !== "string" || value.length > 1e3) return { error: "URL invalide." };
    try {
      const u = new URL(value.trim());
      if (!["http:", "https:"].includes(u.protocol)) return { error: "URL http(s) attendue." };
      return { value: u.toString() };
    } catch {
      return { error: "URL invalide." };
    }
  })
};
function validate(input, schema) {
  const src = input && typeof input === "object" ? input : {};
  const out = {};
  const fields = {};
  for (const [key, check] of Object.entries(schema)) {
    const { value, error } = check(src[key]);
    if (error) fields[key] = error;
    else if (value !== void 0) out[key] = value;
  }
  if (Object.keys(fields).length) throw badRequest("Certains champs sont invalides.", fields);
  return out;
}
function parseId(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw badRequest("Identifiant invalide.");
  return n;
}
var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function parseUuid(value) {
  if (typeof value !== "string" || !UUID_RE.test(value)) throw badRequest("Identifiant invalide.");
  return value.toLowerCase();
}

// node_modules/jose/dist/node/esm/runtime/base64url.js
import { Buffer as Buffer2 } from "node:buffer";

// node_modules/jose/dist/node/esm/lib/buffer_utils.js
var encoder = new TextEncoder();
var decoder = new TextDecoder();
var MAX_INT32 = 2 ** 32;
function concat(...buffers) {
  const size2 = buffers.reduce((acc, { length }) => acc + length, 0);
  const buf = new Uint8Array(size2);
  let i = 0;
  for (const buffer2 of buffers) {
    buf.set(buffer2, i);
    i += buffer2.length;
  }
  return buf;
}

// node_modules/jose/dist/node/esm/runtime/base64url.js
function normalize(input) {
  let encoded = input;
  if (encoded instanceof Uint8Array) {
    encoded = decoder.decode(encoded);
  }
  return encoded;
}
var decode = (input) => new Uint8Array(Buffer2.from(normalize(input), "base64url"));

// node_modules/jose/dist/node/esm/util/errors.js
var JOSEError = class extends Error {
  static code = "ERR_JOSE_GENERIC";
  code = "ERR_JOSE_GENERIC";
  constructor(message2, options) {
    super(message2, options);
    this.name = this.constructor.name;
    Error.captureStackTrace?.(this, this.constructor);
  }
};
var JWTClaimValidationFailed = class extends JOSEError {
  static code = "ERR_JWT_CLAIM_VALIDATION_FAILED";
  code = "ERR_JWT_CLAIM_VALIDATION_FAILED";
  claim;
  reason;
  payload;
  constructor(message2, payload, claim = "unspecified", reason = "unspecified") {
    super(message2, { cause: { claim, reason, payload } });
    this.claim = claim;
    this.reason = reason;
    this.payload = payload;
  }
};
var JWTExpired = class extends JOSEError {
  static code = "ERR_JWT_EXPIRED";
  code = "ERR_JWT_EXPIRED";
  claim;
  reason;
  payload;
  constructor(message2, payload, claim = "unspecified", reason = "unspecified") {
    super(message2, { cause: { claim, reason, payload } });
    this.claim = claim;
    this.reason = reason;
    this.payload = payload;
  }
};
var JOSEAlgNotAllowed = class extends JOSEError {
  static code = "ERR_JOSE_ALG_NOT_ALLOWED";
  code = "ERR_JOSE_ALG_NOT_ALLOWED";
};
var JOSENotSupported = class extends JOSEError {
  static code = "ERR_JOSE_NOT_SUPPORTED";
  code = "ERR_JOSE_NOT_SUPPORTED";
};
var JWSInvalid = class extends JOSEError {
  static code = "ERR_JWS_INVALID";
  code = "ERR_JWS_INVALID";
};
var JWTInvalid = class extends JOSEError {
  static code = "ERR_JWT_INVALID";
  code = "ERR_JWT_INVALID";
};
var JWKSInvalid = class extends JOSEError {
  static code = "ERR_JWKS_INVALID";
  code = "ERR_JWKS_INVALID";
};
var JWKSNoMatchingKey = class extends JOSEError {
  static code = "ERR_JWKS_NO_MATCHING_KEY";
  code = "ERR_JWKS_NO_MATCHING_KEY";
  constructor(message2 = "no applicable key found in the JSON Web Key Set", options) {
    super(message2, options);
  }
};
var JWKSMultipleMatchingKeys = class extends JOSEError {
  [Symbol.asyncIterator];
  static code = "ERR_JWKS_MULTIPLE_MATCHING_KEYS";
  code = "ERR_JWKS_MULTIPLE_MATCHING_KEYS";
  constructor(message2 = "multiple matching keys found in the JSON Web Key Set", options) {
    super(message2, options);
  }
};
var JWKSTimeout = class extends JOSEError {
  static code = "ERR_JWKS_TIMEOUT";
  code = "ERR_JWKS_TIMEOUT";
  constructor(message2 = "request timed out", options) {
    super(message2, options);
  }
};
var JWSSignatureVerificationFailed = class extends JOSEError {
  static code = "ERR_JWS_SIGNATURE_VERIFICATION_FAILED";
  code = "ERR_JWS_SIGNATURE_VERIFICATION_FAILED";
  constructor(message2 = "signature verification failed", options) {
    super(message2, options);
  }
};

// node_modules/jose/dist/node/esm/runtime/is_key_object.js
import * as util from "node:util";
var is_key_object_default = (obj) => util.types.isKeyObject(obj);

// node_modules/jose/dist/node/esm/runtime/webcrypto.js
import * as crypto2 from "node:crypto";
import * as util2 from "node:util";
var webcrypto2 = crypto2.webcrypto;
var webcrypto_default = webcrypto2;
var isCryptoKey = (key) => util2.types.isCryptoKey(key);

// node_modules/jose/dist/node/esm/lib/crypto_key.js
function unusable(name, prop = "algorithm.name") {
  return new TypeError(`CryptoKey does not support this operation, its ${prop} must be ${name}`);
}
function isAlgorithm(algorithm, name) {
  return algorithm.name === name;
}
function getHashLength(hash) {
  return parseInt(hash.name.slice(4), 10);
}
function getNamedCurve(alg) {
  switch (alg) {
    case "ES256":
      return "P-256";
    case "ES384":
      return "P-384";
    case "ES512":
      return "P-521";
    default:
      throw new Error("unreachable");
  }
}
function checkUsage(key, usages) {
  if (usages.length && !usages.some((expected) => key.usages.includes(expected))) {
    let msg = "CryptoKey does not support this operation, its usages must include ";
    if (usages.length > 2) {
      const last = usages.pop();
      msg += `one of ${usages.join(", ")}, or ${last}.`;
    } else if (usages.length === 2) {
      msg += `one of ${usages[0]} or ${usages[1]}.`;
    } else {
      msg += `${usages[0]}.`;
    }
    throw new TypeError(msg);
  }
}
function checkSigCryptoKey(key, alg, ...usages) {
  switch (alg) {
    case "HS256":
    case "HS384":
    case "HS512": {
      if (!isAlgorithm(key.algorithm, "HMAC"))
        throw unusable("HMAC");
      const expected = parseInt(alg.slice(2), 10);
      const actual = getHashLength(key.algorithm.hash);
      if (actual !== expected)
        throw unusable(`SHA-${expected}`, "algorithm.hash");
      break;
    }
    case "RS256":
    case "RS384":
    case "RS512": {
      if (!isAlgorithm(key.algorithm, "RSASSA-PKCS1-v1_5"))
        throw unusable("RSASSA-PKCS1-v1_5");
      const expected = parseInt(alg.slice(2), 10);
      const actual = getHashLength(key.algorithm.hash);
      if (actual !== expected)
        throw unusable(`SHA-${expected}`, "algorithm.hash");
      break;
    }
    case "PS256":
    case "PS384":
    case "PS512": {
      if (!isAlgorithm(key.algorithm, "RSA-PSS"))
        throw unusable("RSA-PSS");
      const expected = parseInt(alg.slice(2), 10);
      const actual = getHashLength(key.algorithm.hash);
      if (actual !== expected)
        throw unusable(`SHA-${expected}`, "algorithm.hash");
      break;
    }
    case "EdDSA": {
      if (key.algorithm.name !== "Ed25519" && key.algorithm.name !== "Ed448") {
        throw unusable("Ed25519 or Ed448");
      }
      break;
    }
    case "ES256":
    case "ES384":
    case "ES512": {
      if (!isAlgorithm(key.algorithm, "ECDSA"))
        throw unusable("ECDSA");
      const expected = getNamedCurve(alg);
      const actual = key.algorithm.namedCurve;
      if (actual !== expected)
        throw unusable(expected, "algorithm.namedCurve");
      break;
    }
    default:
      throw new TypeError("CryptoKey does not support this operation");
  }
  checkUsage(key, usages);
}

// node_modules/jose/dist/node/esm/lib/invalid_key_input.js
function message(msg, actual, ...types5) {
  types5 = types5.filter(Boolean);
  if (types5.length > 2) {
    const last = types5.pop();
    msg += `one of type ${types5.join(", ")}, or ${last}.`;
  } else if (types5.length === 2) {
    msg += `one of type ${types5[0]} or ${types5[1]}.`;
  } else {
    msg += `of type ${types5[0]}.`;
  }
  if (actual == null) {
    msg += ` Received ${actual}`;
  } else if (typeof actual === "function" && actual.name) {
    msg += ` Received function ${actual.name}`;
  } else if (typeof actual === "object" && actual != null) {
    if (actual.constructor?.name) {
      msg += ` Received an instance of ${actual.constructor.name}`;
    }
  }
  return msg;
}
var invalid_key_input_default = (actual, ...types5) => {
  return message("Key must be ", actual, ...types5);
};
function withAlg(alg, actual, ...types5) {
  return message(`Key for the ${alg} algorithm must be `, actual, ...types5);
}

// node_modules/jose/dist/node/esm/runtime/is_key_like.js
var is_key_like_default = (key) => is_key_object_default(key) || isCryptoKey(key);
var types3 = ["KeyObject"];
if (globalThis.CryptoKey || webcrypto_default?.CryptoKey) {
  types3.push("CryptoKey");
}

// node_modules/jose/dist/node/esm/lib/is_disjoint.js
var isDisjoint = (...headers) => {
  const sources = headers.filter(Boolean);
  if (sources.length === 0 || sources.length === 1) {
    return true;
  }
  let acc;
  for (const header of sources) {
    const parameters = Object.keys(header);
    if (!acc || acc.size === 0) {
      acc = new Set(parameters);
      continue;
    }
    for (const parameter of parameters) {
      if (acc.has(parameter)) {
        return false;
      }
      acc.add(parameter);
    }
  }
  return true;
};
var is_disjoint_default = isDisjoint;

// node_modules/jose/dist/node/esm/lib/is_object.js
function isObjectLike(value) {
  return typeof value === "object" && value !== null;
}
function isObject(input) {
  if (!isObjectLike(input) || Object.prototype.toString.call(input) !== "[object Object]") {
    return false;
  }
  if (Object.getPrototypeOf(input) === null) {
    return true;
  }
  let proto = input;
  while (Object.getPrototypeOf(proto) !== null) {
    proto = Object.getPrototypeOf(proto);
  }
  return Object.getPrototypeOf(input) === proto;
}

// node_modules/jose/dist/node/esm/runtime/get_named_curve.js
import { KeyObject } from "node:crypto";

// node_modules/jose/dist/node/esm/lib/is_jwk.js
function isJWK(key) {
  return isObject(key) && typeof key.kty === "string";
}
function isPrivateJWK(key) {
  return key.kty !== "oct" && typeof key.d === "string";
}
function isPublicJWK(key) {
  return key.kty !== "oct" && typeof key.d === "undefined";
}
function isSecretJWK(key) {
  return isJWK(key) && key.kty === "oct" && typeof key.k === "string";
}

// node_modules/jose/dist/node/esm/runtime/get_named_curve.js
var namedCurveToJOSE = (namedCurve) => {
  switch (namedCurve) {
    case "prime256v1":
      return "P-256";
    case "secp384r1":
      return "P-384";
    case "secp521r1":
      return "P-521";
    case "secp256k1":
      return "secp256k1";
    default:
      throw new JOSENotSupported("Unsupported key curve for this operation");
  }
};
var getNamedCurve2 = (kee, raw2) => {
  let key;
  if (isCryptoKey(kee)) {
    key = KeyObject.from(kee);
  } else if (is_key_object_default(kee)) {
    key = kee;
  } else if (isJWK(kee)) {
    return kee.crv;
  } else {
    throw new TypeError(invalid_key_input_default(kee, ...types3));
  }
  if (key.type === "secret") {
    throw new TypeError('only "private" or "public" type keys can be used for this operation');
  }
  switch (key.asymmetricKeyType) {
    case "ed25519":
    case "ed448":
      return `Ed${key.asymmetricKeyType.slice(2)}`;
    case "x25519":
    case "x448":
      return `X${key.asymmetricKeyType.slice(1)}`;
    case "ec": {
      const namedCurve = key.asymmetricKeyDetails.namedCurve;
      if (raw2) {
        return namedCurve;
      }
      return namedCurveToJOSE(namedCurve);
    }
    default:
      throw new TypeError("Invalid asymmetric key type for this operation");
  }
};
var get_named_curve_default = getNamedCurve2;

// node_modules/jose/dist/node/esm/runtime/check_key_length.js
import { KeyObject as KeyObject2 } from "node:crypto";
var check_key_length_default = (key, alg) => {
  let modulusLength;
  try {
    if (key instanceof KeyObject2) {
      modulusLength = key.asymmetricKeyDetails?.modulusLength;
    } else {
      modulusLength = Buffer.from(key.n, "base64url").byteLength << 3;
    }
  } catch {
  }
  if (typeof modulusLength !== "number" || modulusLength < 2048) {
    throw new TypeError(`${alg} requires key modulusLength to be 2048 bits or larger`);
  }
};

// node_modules/jose/dist/node/esm/runtime/jwk_to_key.js
import { createPrivateKey, createPublicKey } from "node:crypto";
var parse2 = (key) => {
  if (key.d) {
    return createPrivateKey({ format: "jwk", key });
  }
  return createPublicKey({ format: "jwk", key });
};
var jwk_to_key_default = parse2;

// node_modules/jose/dist/node/esm/key/import.js
async function importJWK(jwk, alg) {
  if (!isObject(jwk)) {
    throw new TypeError("JWK must be an object");
  }
  alg ||= jwk.alg;
  switch (jwk.kty) {
    case "oct":
      if (typeof jwk.k !== "string" || !jwk.k) {
        throw new TypeError('missing "k" (Key Value) Parameter value');
      }
      return decode(jwk.k);
    case "RSA":
      if (jwk.oth !== void 0) {
        throw new JOSENotSupported('RSA JWK "oth" (Other Primes Info) Parameter value is not supported');
      }
    case "EC":
    case "OKP":
      return jwk_to_key_default({ ...jwk, alg });
    default:
      throw new JOSENotSupported('Unsupported "kty" (Key Type) Parameter value');
  }
}

// node_modules/jose/dist/node/esm/lib/check_key_type.js
var tag = (key) => key?.[Symbol.toStringTag];
var jwkMatchesOp = (alg, key, usage) => {
  if (key.use !== void 0 && key.use !== "sig") {
    throw new TypeError("Invalid key for this operation, when present its use must be sig");
  }
  if (key.key_ops !== void 0 && key.key_ops.includes?.(usage) !== true) {
    throw new TypeError(`Invalid key for this operation, when present its key_ops must include ${usage}`);
  }
  if (key.alg !== void 0 && key.alg !== alg) {
    throw new TypeError(`Invalid key for this operation, when present its alg must be ${alg}`);
  }
  return true;
};
var symmetricTypeCheck = (alg, key, usage, allowJwk) => {
  if (key instanceof Uint8Array)
    return;
  if (allowJwk && isJWK(key)) {
    if (isSecretJWK(key) && jwkMatchesOp(alg, key, usage))
      return;
    throw new TypeError(`JSON Web Key for symmetric algorithms must have JWK "kty" (Key Type) equal to "oct" and the JWK "k" (Key Value) present`);
  }
  if (!is_key_like_default(key)) {
    throw new TypeError(withAlg(alg, key, ...types3, "Uint8Array", allowJwk ? "JSON Web Key" : null));
  }
  if (key.type !== "secret") {
    throw new TypeError(`${tag(key)} instances for symmetric algorithms must be of type "secret"`);
  }
};
var asymmetricTypeCheck = (alg, key, usage, allowJwk) => {
  if (allowJwk && isJWK(key)) {
    switch (usage) {
      case "sign":
        if (isPrivateJWK(key) && jwkMatchesOp(alg, key, usage))
          return;
        throw new TypeError(`JSON Web Key for this operation be a private JWK`);
      case "verify":
        if (isPublicJWK(key) && jwkMatchesOp(alg, key, usage))
          return;
        throw new TypeError(`JSON Web Key for this operation be a public JWK`);
    }
  }
  if (!is_key_like_default(key)) {
    throw new TypeError(withAlg(alg, key, ...types3, allowJwk ? "JSON Web Key" : null));
  }
  if (key.type === "secret") {
    throw new TypeError(`${tag(key)} instances for asymmetric algorithms must not be of type "secret"`);
  }
  if (usage === "sign" && key.type === "public") {
    throw new TypeError(`${tag(key)} instances for asymmetric algorithm signing must be of type "private"`);
  }
  if (usage === "decrypt" && key.type === "public") {
    throw new TypeError(`${tag(key)} instances for asymmetric algorithm decryption must be of type "private"`);
  }
  if (key.algorithm && usage === "verify" && key.type === "private") {
    throw new TypeError(`${tag(key)} instances for asymmetric algorithm verifying must be of type "public"`);
  }
  if (key.algorithm && usage === "encrypt" && key.type === "private") {
    throw new TypeError(`${tag(key)} instances for asymmetric algorithm encryption must be of type "public"`);
  }
};
function checkKeyType(allowJwk, alg, key, usage) {
  const symmetric = alg.startsWith("HS") || alg === "dir" || alg.startsWith("PBES2") || /^A\d{3}(?:GCM)?KW$/.test(alg);
  if (symmetric) {
    symmetricTypeCheck(alg, key, usage, allowJwk);
  } else {
    asymmetricTypeCheck(alg, key, usage, allowJwk);
  }
}
var check_key_type_default = checkKeyType.bind(void 0, false);
var checkKeyTypeWithJwk = checkKeyType.bind(void 0, true);

// node_modules/jose/dist/node/esm/lib/validate_crit.js
function validateCrit(Err, recognizedDefault, recognizedOption, protectedHeader, joseHeader) {
  if (joseHeader.crit !== void 0 && protectedHeader?.crit === void 0) {
    throw new Err('"crit" (Critical) Header Parameter MUST be integrity protected');
  }
  if (!protectedHeader || protectedHeader.crit === void 0) {
    return /* @__PURE__ */ new Set();
  }
  if (!Array.isArray(protectedHeader.crit) || protectedHeader.crit.length === 0 || protectedHeader.crit.some((input) => typeof input !== "string" || input.length === 0)) {
    throw new Err('"crit" (Critical) Header Parameter MUST be an array of non-empty strings when present');
  }
  let recognized;
  if (recognizedOption !== void 0) {
    recognized = new Map([...Object.entries(recognizedOption), ...recognizedDefault.entries()]);
  } else {
    recognized = recognizedDefault;
  }
  for (const parameter of protectedHeader.crit) {
    if (!recognized.has(parameter)) {
      throw new JOSENotSupported(`Extension Header Parameter "${parameter}" is not recognized`);
    }
    if (joseHeader[parameter] === void 0) {
      throw new Err(`Extension Header Parameter "${parameter}" is missing`);
    }
    if (recognized.get(parameter) && protectedHeader[parameter] === void 0) {
      throw new Err(`Extension Header Parameter "${parameter}" MUST be integrity protected`);
    }
  }
  return new Set(protectedHeader.crit);
}
var validate_crit_default = validateCrit;

// node_modules/jose/dist/node/esm/lib/validate_algorithms.js
var validateAlgorithms = (option, algorithms) => {
  if (algorithms !== void 0 && (!Array.isArray(algorithms) || algorithms.some((s) => typeof s !== "string"))) {
    throw new TypeError(`"${option}" option must be an array of strings`);
  }
  if (!algorithms) {
    return void 0;
  }
  return new Set(algorithms);
};
var validate_algorithms_default = validateAlgorithms;

// node_modules/jose/dist/node/esm/runtime/verify.js
import * as crypto4 from "node:crypto";
import { promisify as promisify2 } from "node:util";

// node_modules/jose/dist/node/esm/runtime/dsa_digest.js
function dsaDigest(alg) {
  switch (alg) {
    case "PS256":
    case "RS256":
    case "ES256":
    case "ES256K":
      return "sha256";
    case "PS384":
    case "RS384":
    case "ES384":
      return "sha384";
    case "PS512":
    case "RS512":
    case "ES512":
      return "sha512";
    case "EdDSA":
      return void 0;
    default:
      throw new JOSENotSupported(`alg ${alg} is not supported either by JOSE or your javascript runtime`);
  }
}

// node_modules/jose/dist/node/esm/runtime/node_key.js
import { constants, KeyObject as KeyObject3 } from "node:crypto";
var ecCurveAlgMap = /* @__PURE__ */ new Map([
  ["ES256", "P-256"],
  ["ES256K", "secp256k1"],
  ["ES384", "P-384"],
  ["ES512", "P-521"]
]);
function keyForCrypto(alg, key) {
  let asymmetricKeyType;
  let asymmetricKeyDetails;
  let isJWK2;
  if (key instanceof KeyObject3) {
    asymmetricKeyType = key.asymmetricKeyType;
    asymmetricKeyDetails = key.asymmetricKeyDetails;
  } else {
    isJWK2 = true;
    switch (key.kty) {
      case "RSA":
        asymmetricKeyType = "rsa";
        break;
      case "EC":
        asymmetricKeyType = "ec";
        break;
      case "OKP": {
        if (key.crv === "Ed25519") {
          asymmetricKeyType = "ed25519";
          break;
        }
        if (key.crv === "Ed448") {
          asymmetricKeyType = "ed448";
          break;
        }
        throw new TypeError("Invalid key for this operation, its crv must be Ed25519 or Ed448");
      }
      default:
        throw new TypeError("Invalid key for this operation, its kty must be RSA, OKP, or EC");
    }
  }
  let options;
  switch (alg) {
    case "EdDSA":
      if (!["ed25519", "ed448"].includes(asymmetricKeyType)) {
        throw new TypeError("Invalid key for this operation, its asymmetricKeyType must be ed25519 or ed448");
      }
      break;
    case "RS256":
    case "RS384":
    case "RS512":
      if (asymmetricKeyType !== "rsa") {
        throw new TypeError("Invalid key for this operation, its asymmetricKeyType must be rsa");
      }
      check_key_length_default(key, alg);
      break;
    case "PS256":
    case "PS384":
    case "PS512":
      if (asymmetricKeyType === "rsa-pss") {
        const { hashAlgorithm, mgf1HashAlgorithm, saltLength } = asymmetricKeyDetails;
        const length = parseInt(alg.slice(-3), 10);
        if (hashAlgorithm !== void 0 && (hashAlgorithm !== `sha${length}` || mgf1HashAlgorithm !== hashAlgorithm)) {
          throw new TypeError(`Invalid key for this operation, its RSA-PSS parameters do not meet the requirements of "alg" ${alg}`);
        }
        if (saltLength !== void 0 && saltLength > length >> 3) {
          throw new TypeError(`Invalid key for this operation, its RSA-PSS parameter saltLength does not meet the requirements of "alg" ${alg}`);
        }
      } else if (asymmetricKeyType !== "rsa") {
        throw new TypeError("Invalid key for this operation, its asymmetricKeyType must be rsa or rsa-pss");
      }
      check_key_length_default(key, alg);
      options = {
        padding: constants.RSA_PKCS1_PSS_PADDING,
        saltLength: constants.RSA_PSS_SALTLEN_DIGEST
      };
      break;
    case "ES256":
    case "ES256K":
    case "ES384":
    case "ES512": {
      if (asymmetricKeyType !== "ec") {
        throw new TypeError("Invalid key for this operation, its asymmetricKeyType must be ec");
      }
      const actual = get_named_curve_default(key);
      const expected = ecCurveAlgMap.get(alg);
      if (actual !== expected) {
        throw new TypeError(`Invalid key curve for the algorithm, its curve must be ${expected}, got ${actual}`);
      }
      options = { dsaEncoding: "ieee-p1363" };
      break;
    }
    default:
      throw new JOSENotSupported(`alg ${alg} is not supported either by JOSE or your javascript runtime`);
  }
  if (isJWK2) {
    return { format: "jwk", key, ...options };
  }
  return options ? { ...options, key } : key;
}

// node_modules/jose/dist/node/esm/runtime/sign.js
import * as crypto3 from "node:crypto";
import { promisify } from "node:util";

// node_modules/jose/dist/node/esm/runtime/hmac_digest.js
function hmacDigest(alg) {
  switch (alg) {
    case "HS256":
      return "sha256";
    case "HS384":
      return "sha384";
    case "HS512":
      return "sha512";
    default:
      throw new JOSENotSupported(`alg ${alg} is not supported either by JOSE or your javascript runtime`);
  }
}

// node_modules/jose/dist/node/esm/runtime/get_sign_verify_key.js
import { KeyObject as KeyObject4, createSecretKey } from "node:crypto";
function getSignVerifyKey(alg, key, usage) {
  if (key instanceof Uint8Array) {
    if (!alg.startsWith("HS")) {
      throw new TypeError(invalid_key_input_default(key, ...types3));
    }
    return createSecretKey(key);
  }
  if (key instanceof KeyObject4) {
    return key;
  }
  if (isCryptoKey(key)) {
    checkSigCryptoKey(key, alg, usage);
    return KeyObject4.from(key);
  }
  if (isJWK(key)) {
    if (alg.startsWith("HS")) {
      return createSecretKey(Buffer.from(key.k, "base64url"));
    }
    return key;
  }
  throw new TypeError(invalid_key_input_default(key, ...types3, "Uint8Array", "JSON Web Key"));
}

// node_modules/jose/dist/node/esm/runtime/sign.js
var oneShotSign = promisify(crypto3.sign);
var sign2 = async (alg, key, data) => {
  const k = getSignVerifyKey(alg, key, "sign");
  if (alg.startsWith("HS")) {
    const hmac2 = crypto3.createHmac(hmacDigest(alg), k);
    hmac2.update(data);
    return hmac2.digest();
  }
  return oneShotSign(dsaDigest(alg), data, keyForCrypto(alg, k));
};
var sign_default = sign2;

// node_modules/jose/dist/node/esm/runtime/verify.js
var oneShotVerify = promisify2(crypto4.verify);
var verify2 = async (alg, key, signature, data) => {
  const k = getSignVerifyKey(alg, key, "verify");
  if (alg.startsWith("HS")) {
    const expected = await sign_default(alg, k, data);
    const actual = signature;
    try {
      return crypto4.timingSafeEqual(actual, expected);
    } catch {
      return false;
    }
  }
  const algorithm = dsaDigest(alg);
  const keyInput = keyForCrypto(alg, k);
  try {
    return await oneShotVerify(algorithm, data, keyInput, signature);
  } catch {
    return false;
  }
};
var verify_default = verify2;

// node_modules/jose/dist/node/esm/jws/flattened/verify.js
async function flattenedVerify(jws, key, options) {
  if (!isObject(jws)) {
    throw new JWSInvalid("Flattened JWS must be an object");
  }
  if (jws.protected === void 0 && jws.header === void 0) {
    throw new JWSInvalid('Flattened JWS must have either of the "protected" or "header" members');
  }
  if (jws.protected !== void 0 && typeof jws.protected !== "string") {
    throw new JWSInvalid("JWS Protected Header incorrect type");
  }
  if (jws.payload === void 0) {
    throw new JWSInvalid("JWS Payload missing");
  }
  if (typeof jws.signature !== "string") {
    throw new JWSInvalid("JWS Signature missing or incorrect type");
  }
  if (jws.header !== void 0 && !isObject(jws.header)) {
    throw new JWSInvalid("JWS Unprotected Header incorrect type");
  }
  let parsedProt = {};
  if (jws.protected) {
    try {
      const protectedHeader = decode(jws.protected);
      parsedProt = JSON.parse(decoder.decode(protectedHeader));
    } catch {
      throw new JWSInvalid("JWS Protected Header is invalid");
    }
  }
  if (!is_disjoint_default(parsedProt, jws.header)) {
    throw new JWSInvalid("JWS Protected and JWS Unprotected Header Parameter names must be disjoint");
  }
  const joseHeader = {
    ...parsedProt,
    ...jws.header
  };
  const extensions = validate_crit_default(JWSInvalid, /* @__PURE__ */ new Map([["b64", true]]), options?.crit, parsedProt, joseHeader);
  let b64 = true;
  if (extensions.has("b64")) {
    b64 = parsedProt.b64;
    if (typeof b64 !== "boolean") {
      throw new JWSInvalid('The "b64" (base64url-encode payload) Header Parameter must be a boolean');
    }
  }
  const { alg } = joseHeader;
  if (typeof alg !== "string" || !alg) {
    throw new JWSInvalid('JWS "alg" (Algorithm) Header Parameter missing or invalid');
  }
  const algorithms = options && validate_algorithms_default("algorithms", options.algorithms);
  if (algorithms && !algorithms.has(alg)) {
    throw new JOSEAlgNotAllowed('"alg" (Algorithm) Header Parameter value not allowed');
  }
  if (b64) {
    if (typeof jws.payload !== "string") {
      throw new JWSInvalid("JWS Payload must be a string");
    }
  } else if (typeof jws.payload !== "string" && !(jws.payload instanceof Uint8Array)) {
    throw new JWSInvalid("JWS Payload must be a string or an Uint8Array instance");
  }
  let resolvedKey = false;
  if (typeof key === "function") {
    key = await key(parsedProt, jws);
    resolvedKey = true;
    checkKeyTypeWithJwk(alg, key, "verify");
    if (isJWK(key)) {
      key = await importJWK(key, alg);
    }
  } else {
    checkKeyTypeWithJwk(alg, key, "verify");
  }
  const data = concat(encoder.encode(jws.protected ?? ""), encoder.encode("."), typeof jws.payload === "string" ? encoder.encode(jws.payload) : jws.payload);
  let signature;
  try {
    signature = decode(jws.signature);
  } catch {
    throw new JWSInvalid("Failed to base64url decode the signature");
  }
  const verified = await verify_default(alg, key, signature, data);
  if (!verified) {
    throw new JWSSignatureVerificationFailed();
  }
  let payload;
  if (b64) {
    try {
      payload = decode(jws.payload);
    } catch {
      throw new JWSInvalid("Failed to base64url decode the payload");
    }
  } else if (typeof jws.payload === "string") {
    payload = encoder.encode(jws.payload);
  } else {
    payload = jws.payload;
  }
  const result = { payload };
  if (jws.protected !== void 0) {
    result.protectedHeader = parsedProt;
  }
  if (jws.header !== void 0) {
    result.unprotectedHeader = jws.header;
  }
  if (resolvedKey) {
    return { ...result, key };
  }
  return result;
}

// node_modules/jose/dist/node/esm/jws/compact/verify.js
async function compactVerify(jws, key, options) {
  if (jws instanceof Uint8Array) {
    jws = decoder.decode(jws);
  }
  if (typeof jws !== "string") {
    throw new JWSInvalid("Compact JWS must be a string or Uint8Array");
  }
  const { 0: protectedHeader, 1: payload, 2: signature, length } = jws.split(".");
  if (length !== 3) {
    throw new JWSInvalid("Invalid Compact JWS");
  }
  const verified = await flattenedVerify({ payload, protected: protectedHeader, signature }, key, options);
  const result = { payload: verified.payload, protectedHeader: verified.protectedHeader };
  if (typeof key === "function") {
    return { ...result, key: verified.key };
  }
  return result;
}

// node_modules/jose/dist/node/esm/lib/epoch.js
var epoch_default = (date) => Math.floor(date.getTime() / 1e3);

// node_modules/jose/dist/node/esm/lib/secs.js
var minute = 60;
var hour = minute * 60;
var day = hour * 24;
var week = day * 7;
var year = day * 365.25;
var REGEX = /^(\+|\-)? ?(\d+|\d+\.\d+) ?(seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)(?: (ago|from now))?$/i;
var secs_default = (str) => {
  const matched = REGEX.exec(str);
  if (!matched || matched[4] && matched[1]) {
    throw new TypeError("Invalid time period format");
  }
  const value = parseFloat(matched[2]);
  const unit = matched[3].toLowerCase();
  let numericDate;
  switch (unit) {
    case "sec":
    case "secs":
    case "second":
    case "seconds":
    case "s":
      numericDate = Math.round(value);
      break;
    case "minute":
    case "minutes":
    case "min":
    case "mins":
    case "m":
      numericDate = Math.round(value * minute);
      break;
    case "hour":
    case "hours":
    case "hr":
    case "hrs":
    case "h":
      numericDate = Math.round(value * hour);
      break;
    case "day":
    case "days":
    case "d":
      numericDate = Math.round(value * day);
      break;
    case "week":
    case "weeks":
    case "w":
      numericDate = Math.round(value * week);
      break;
    default:
      numericDate = Math.round(value * year);
      break;
  }
  if (matched[1] === "-" || matched[4] === "ago") {
    return -numericDate;
  }
  return numericDate;
};

// node_modules/jose/dist/node/esm/lib/jwt_claims_set.js
var normalizeTyp = (value) => value.toLowerCase().replace(/^application\//, "");
var checkAudiencePresence = (audPayload, audOption) => {
  if (typeof audPayload === "string") {
    return audOption.includes(audPayload);
  }
  if (Array.isArray(audPayload)) {
    return audOption.some(Set.prototype.has.bind(new Set(audPayload)));
  }
  return false;
};
var jwt_claims_set_default = (protectedHeader, encodedPayload, options = {}) => {
  let payload;
  try {
    payload = JSON.parse(decoder.decode(encodedPayload));
  } catch {
  }
  if (!isObject(payload)) {
    throw new JWTInvalid("JWT Claims Set must be a top-level JSON object");
  }
  const { typ } = options;
  if (typ && (typeof protectedHeader.typ !== "string" || normalizeTyp(protectedHeader.typ) !== normalizeTyp(typ))) {
    throw new JWTClaimValidationFailed('unexpected "typ" JWT header value', payload, "typ", "check_failed");
  }
  const { requiredClaims = [], issuer, subject, audience, maxTokenAge } = options;
  const presenceCheck = [...requiredClaims];
  if (maxTokenAge !== void 0)
    presenceCheck.push("iat");
  if (audience !== void 0)
    presenceCheck.push("aud");
  if (subject !== void 0)
    presenceCheck.push("sub");
  if (issuer !== void 0)
    presenceCheck.push("iss");
  for (const claim of new Set(presenceCheck.reverse())) {
    if (!(claim in payload)) {
      throw new JWTClaimValidationFailed(`missing required "${claim}" claim`, payload, claim, "missing");
    }
  }
  if (issuer && !(Array.isArray(issuer) ? issuer : [issuer]).includes(payload.iss)) {
    throw new JWTClaimValidationFailed('unexpected "iss" claim value', payload, "iss", "check_failed");
  }
  if (subject && payload.sub !== subject) {
    throw new JWTClaimValidationFailed('unexpected "sub" claim value', payload, "sub", "check_failed");
  }
  if (audience && !checkAudiencePresence(payload.aud, typeof audience === "string" ? [audience] : audience)) {
    throw new JWTClaimValidationFailed('unexpected "aud" claim value', payload, "aud", "check_failed");
  }
  let tolerance;
  switch (typeof options.clockTolerance) {
    case "string":
      tolerance = secs_default(options.clockTolerance);
      break;
    case "number":
      tolerance = options.clockTolerance;
      break;
    case "undefined":
      tolerance = 0;
      break;
    default:
      throw new TypeError("Invalid clockTolerance option type");
  }
  const { currentDate } = options;
  const now = epoch_default(currentDate || /* @__PURE__ */ new Date());
  if ((payload.iat !== void 0 || maxTokenAge) && typeof payload.iat !== "number") {
    throw new JWTClaimValidationFailed('"iat" claim must be a number', payload, "iat", "invalid");
  }
  if (payload.nbf !== void 0) {
    if (typeof payload.nbf !== "number") {
      throw new JWTClaimValidationFailed('"nbf" claim must be a number', payload, "nbf", "invalid");
    }
    if (payload.nbf > now + tolerance) {
      throw new JWTClaimValidationFailed('"nbf" claim timestamp check failed', payload, "nbf", "check_failed");
    }
  }
  if (payload.exp !== void 0) {
    if (typeof payload.exp !== "number") {
      throw new JWTClaimValidationFailed('"exp" claim must be a number', payload, "exp", "invalid");
    }
    if (payload.exp <= now - tolerance) {
      throw new JWTExpired('"exp" claim timestamp check failed', payload, "exp", "check_failed");
    }
  }
  if (maxTokenAge) {
    const age = now - payload.iat;
    const max = typeof maxTokenAge === "number" ? maxTokenAge : secs_default(maxTokenAge);
    if (age - tolerance > max) {
      throw new JWTExpired('"iat" claim timestamp check failed (too far in the past)', payload, "iat", "check_failed");
    }
    if (age < 0 - tolerance) {
      throw new JWTClaimValidationFailed('"iat" claim timestamp check failed (it should be in the past)', payload, "iat", "check_failed");
    }
  }
  return payload;
};

// node_modules/jose/dist/node/esm/jwt/verify.js
async function jwtVerify(jwt, key, options) {
  const verified = await compactVerify(jwt, key, options);
  if (verified.protectedHeader.crit?.includes("b64") && verified.protectedHeader.b64 === false) {
    throw new JWTInvalid("JWTs MUST NOT use unencoded payload");
  }
  const payload = jwt_claims_set_default(verified.protectedHeader, verified.payload, options);
  const result = { payload, protectedHeader: verified.protectedHeader };
  if (typeof key === "function") {
    return { ...result, key: verified.key };
  }
  return result;
}

// node_modules/jose/dist/node/esm/jwks/local.js
function getKtyFromAlg(alg) {
  switch (typeof alg === "string" && alg.slice(0, 2)) {
    case "RS":
    case "PS":
      return "RSA";
    case "ES":
      return "EC";
    case "Ed":
      return "OKP";
    default:
      throw new JOSENotSupported('Unsupported "alg" value for a JSON Web Key Set');
  }
}
function isJWKSLike(jwks) {
  return jwks && typeof jwks === "object" && Array.isArray(jwks.keys) && jwks.keys.every(isJWKLike);
}
function isJWKLike(key) {
  return isObject(key);
}
function clone(obj) {
  if (typeof structuredClone === "function") {
    return structuredClone(obj);
  }
  return JSON.parse(JSON.stringify(obj));
}
var LocalJWKSet = class {
  _jwks;
  _cached = /* @__PURE__ */ new WeakMap();
  constructor(jwks) {
    if (!isJWKSLike(jwks)) {
      throw new JWKSInvalid("JSON Web Key Set malformed");
    }
    this._jwks = clone(jwks);
  }
  async getKey(protectedHeader, token) {
    const { alg, kid } = { ...protectedHeader, ...token?.header };
    const kty = getKtyFromAlg(alg);
    const candidates = this._jwks.keys.filter((jwk2) => {
      let candidate = kty === jwk2.kty;
      if (candidate && typeof kid === "string") {
        candidate = kid === jwk2.kid;
      }
      if (candidate && typeof jwk2.alg === "string") {
        candidate = alg === jwk2.alg;
      }
      if (candidate && typeof jwk2.use === "string") {
        candidate = jwk2.use === "sig";
      }
      if (candidate && Array.isArray(jwk2.key_ops)) {
        candidate = jwk2.key_ops.includes("verify");
      }
      if (candidate && alg === "EdDSA") {
        candidate = jwk2.crv === "Ed25519" || jwk2.crv === "Ed448";
      }
      if (candidate) {
        switch (alg) {
          case "ES256":
            candidate = jwk2.crv === "P-256";
            break;
          case "ES256K":
            candidate = jwk2.crv === "secp256k1";
            break;
          case "ES384":
            candidate = jwk2.crv === "P-384";
            break;
          case "ES512":
            candidate = jwk2.crv === "P-521";
            break;
        }
      }
      return candidate;
    });
    const { 0: jwk, length } = candidates;
    if (length === 0) {
      throw new JWKSNoMatchingKey();
    }
    if (length !== 1) {
      const error = new JWKSMultipleMatchingKeys();
      const { _cached } = this;
      error[Symbol.asyncIterator] = async function* () {
        for (const jwk2 of candidates) {
          try {
            yield await importWithAlgCache(_cached, jwk2, alg);
          } catch {
          }
        }
      };
      throw error;
    }
    return importWithAlgCache(this._cached, jwk, alg);
  }
};
async function importWithAlgCache(cache, jwk, alg) {
  const cached = cache.get(jwk) || cache.set(jwk, {}).get(jwk);
  if (cached[alg] === void 0) {
    const key = await importJWK({ ...jwk, ext: true }, alg);
    if (key instanceof Uint8Array || key.type !== "public") {
      throw new JWKSInvalid("JSON Web Key Set members must be public keys");
    }
    cached[alg] = key;
  }
  return cached[alg];
}
function createLocalJWKSet(jwks) {
  const set = new LocalJWKSet(jwks);
  const localJWKSet = async (protectedHeader, token) => set.getKey(protectedHeader, token);
  Object.defineProperties(localJWKSet, {
    jwks: {
      value: () => clone(set._jwks),
      enumerable: true,
      configurable: false,
      writable: false
    }
  });
  return localJWKSet;
}

// node_modules/jose/dist/node/esm/runtime/fetch_jwks.js
import * as http from "node:http";
import * as https from "node:https";
import { once } from "node:events";
var fetchJwks = async (url, timeout, options) => {
  let get3;
  switch (url.protocol) {
    case "https:":
      get3 = https.get;
      break;
    case "http:":
      get3 = http.get;
      break;
    default:
      throw new TypeError("Unsupported URL protocol.");
  }
  const { agent, headers } = options;
  const req = get3(url.href, {
    agent,
    timeout,
    headers
  });
  const [response] = await Promise.race([once(req, "response"), once(req, "timeout")]);
  if (!response) {
    req.destroy();
    throw new JWKSTimeout();
  }
  if (response.statusCode !== 200) {
    throw new JOSEError("Expected 200 OK from the JSON Web Key Set HTTP response");
  }
  const parts = [];
  for await (const part of response) {
    parts.push(part);
  }
  try {
    return JSON.parse(decoder.decode(concat(...parts)));
  } catch {
    throw new JOSEError("Failed to parse the JSON Web Key Set HTTP response as JSON");
  }
};
var fetch_jwks_default = fetchJwks;

// node_modules/jose/dist/node/esm/jwks/remote.js
function isCloudflareWorkers() {
  return typeof WebSocketPair !== "undefined" || typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers" || typeof EdgeRuntime !== "undefined" && EdgeRuntime === "vercel";
}
var USER_AGENT;
if (typeof navigator === "undefined" || !navigator.userAgent?.startsWith?.("Mozilla/5.0 ")) {
  const NAME = "jose";
  const VERSION2 = "v5.9.6";
  USER_AGENT = `${NAME}/${VERSION2}`;
}
var jwksCache = Symbol();
function isFreshJwksCache(input, cacheMaxAge) {
  if (typeof input !== "object" || input === null) {
    return false;
  }
  if (!("uat" in input) || typeof input.uat !== "number" || Date.now() - input.uat >= cacheMaxAge) {
    return false;
  }
  if (!("jwks" in input) || !isObject(input.jwks) || !Array.isArray(input.jwks.keys) || !Array.prototype.every.call(input.jwks.keys, isObject)) {
    return false;
  }
  return true;
}
var RemoteJWKSet = class {
  _url;
  _timeoutDuration;
  _cooldownDuration;
  _cacheMaxAge;
  _jwksTimestamp;
  _pendingFetch;
  _options;
  _local;
  _cache;
  constructor(url, options) {
    if (!(url instanceof URL)) {
      throw new TypeError("url must be an instance of URL");
    }
    this._url = new URL(url.href);
    this._options = { agent: options?.agent, headers: options?.headers };
    this._timeoutDuration = typeof options?.timeoutDuration === "number" ? options?.timeoutDuration : 5e3;
    this._cooldownDuration = typeof options?.cooldownDuration === "number" ? options?.cooldownDuration : 3e4;
    this._cacheMaxAge = typeof options?.cacheMaxAge === "number" ? options?.cacheMaxAge : 6e5;
    if (options?.[jwksCache] !== void 0) {
      this._cache = options?.[jwksCache];
      if (isFreshJwksCache(options?.[jwksCache], this._cacheMaxAge)) {
        this._jwksTimestamp = this._cache.uat;
        this._local = createLocalJWKSet(this._cache.jwks);
      }
    }
  }
  coolingDown() {
    return typeof this._jwksTimestamp === "number" ? Date.now() < this._jwksTimestamp + this._cooldownDuration : false;
  }
  fresh() {
    return typeof this._jwksTimestamp === "number" ? Date.now() < this._jwksTimestamp + this._cacheMaxAge : false;
  }
  async getKey(protectedHeader, token) {
    if (!this._local || !this.fresh()) {
      await this.reload();
    }
    try {
      return await this._local(protectedHeader, token);
    } catch (err) {
      if (err instanceof JWKSNoMatchingKey) {
        if (this.coolingDown() === false) {
          await this.reload();
          return this._local(protectedHeader, token);
        }
      }
      throw err;
    }
  }
  async reload() {
    if (this._pendingFetch && isCloudflareWorkers()) {
      this._pendingFetch = void 0;
    }
    const headers = new Headers(this._options.headers);
    if (USER_AGENT && !headers.has("User-Agent")) {
      headers.set("User-Agent", USER_AGENT);
      this._options.headers = Object.fromEntries(headers.entries());
    }
    this._pendingFetch ||= fetch_jwks_default(this._url, this._timeoutDuration, this._options).then((json) => {
      this._local = createLocalJWKSet(json);
      if (this._cache) {
        this._cache.uat = Date.now();
        this._cache.jwks = json;
      }
      this._jwksTimestamp = Date.now();
      this._pendingFetch = void 0;
    }).catch((err) => {
      this._pendingFetch = void 0;
      throw err;
    });
    await this._pendingFetch;
  }
};
function createRemoteJWKSet(url, options) {
  const set = new RemoteJWKSet(url, options);
  const remoteJWKSet = async (protectedHeader, token) => set.getKey(protectedHeader, token);
  Object.defineProperties(remoteJWKSet, {
    coolingDown: {
      get: () => set.coolingDown(),
      enumerable: true,
      configurable: false
    },
    fresh: {
      get: () => set.fresh(),
      enumerable: true,
      configurable: false
    },
    reload: {
      value: () => set.reload(),
      enumerable: true,
      configurable: false,
      writable: false
    },
    reloading: {
      get: () => !!set._pendingFetch,
      enumerable: true,
      configurable: false
    },
    jwks: {
      value: () => set._local?.jwks(),
      enumerable: true,
      configurable: false,
      writable: false
    }
  });
  return remoteJWKSet;
}

// node_modules/jose/dist/node/esm/util/base64url.js
var decode2 = decode;

// node_modules/jose/dist/node/esm/util/decode_protected_header.js
function decodeProtectedHeader(token) {
  let protectedB64u;
  if (typeof token === "string") {
    const parts = token.split(".");
    if (parts.length === 3 || parts.length === 5) {
      ;
      [protectedB64u] = parts;
    }
  } else if (typeof token === "object" && token) {
    if ("protected" in token) {
      protectedB64u = token.protected;
    } else {
      throw new TypeError("Token does not contain a Protected Header");
    }
  }
  try {
    if (typeof protectedB64u !== "string" || !protectedB64u) {
      throw new Error();
    }
    const result = JSON.parse(decoder.decode(decode2(protectedB64u)));
    if (!isObject(result)) {
      throw new Error();
    }
    return result;
  } catch {
    throw new TypeError("Invalid Token or Protected Header formatting");
  }
}

// src/services/supabase.js
var AuthError = class extends Error {
  constructor(status, code, message2) {
    super(message2 || code);
    this.status = status;
    this.code = code;
  }
};
var jwksCache2 = /* @__PURE__ */ new Map();
function createSupabase(env) {
  const base = String(env.SUPABASE_URL || "").replace(/\/$/, "");
  if (!base || !env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new HttpError(503, "Configuration Supabase manquante (SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY).", "NOT_CONFIGURED");
  }
  const anonHeaders = { apikey: env.SUPABASE_ANON_KEY, "Content-Type": "application/json" };
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  const keyIsJwt = key.split(".").length === 3;
  const serviceAuth = keyIsJwt ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key };
  const adminHeaders = { ...serviceAuth, "Content-Type": "application/json" };
  async function call(path, { method = "POST", headers = anonHeaders, body } = {}) {
    let res;
    try {
      res = await fetch(base + path, { method, headers, body: body === void 0 ? void 0 : JSON.stringify(body) });
    } catch {
      throw new HttpError(502, "Le service d\u2019authentification est injoignable. R\xE9essayez.", "AUTH_UNAVAILABLE");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const code = data.error_code || data.code || data.error || `http_${res.status}`;
      throw new AuthError(res.status, String(code), data.msg || data.error_description || data.message);
    }
    return data;
  }
  const session = (d) => ({ accessToken: d.access_token, refreshToken: d.refresh_token, expiresIn: d.expires_in || 3600 });
  let jwks = jwksCache2.get(base);
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(`${base}/auth/v1/.well-known/jwks.json`));
    jwksCache2.set(base, jwks);
  }
  return {
    /** Inscription. Retourne { userId, session | null } (session null si confirmation d'e-mail requise). */
    async signUp(email, password, redirectTo) {
      const d = await call(`/auth/v1/signup?redirect_to=${encodeURIComponent(redirectTo)}`, { body: { email, password } });
      const user = d.user || d;
      if (!user.id || Array.isArray(user.identities) && user.identities.length === 0) throw new AuthError(422, "user_already_exists");
      return { userId: user.id, session: d.access_token ? session(d) : null };
    },
    async signIn(email, password) {
      const d = await call("/auth/v1/token?grant_type=password", { body: { email, password } });
      return { userId: d.user.id, session: session(d) };
    },
    async refresh(refreshToken) {
      const d = await call("/auth/v1/token?grant_type=refresh_token", { body: { refresh_token: refreshToken } });
      return { userId: d.user.id, session: session(d) };
    },
    /** Verifie la signature et l'expiration d'un jeton d'acces. Retourne les "claims" ou null. */
    async verify(token) {
      if (!token) return null;
      try {
        const { alg } = decodeProtectedHeader(token);
        const opts = { issuer: `${base}/auth/v1`, audience: "authenticated" };
        const { payload } = alg === "HS256" ? await jwtVerify(token, new TextEncoder().encode(env.SUPABASE_JWT_SECRET || ""), opts) : await jwtVerify(token, jwks, opts);
        return payload;
      } catch {
        return null;
      }
    },
    async sendRecovery(email, redirectTo) {
      await call(`/auth/v1/recover?redirect_to=${encodeURIComponent(redirectTo)}`, { body: { email } });
    },
    async generateRecoveryLink(email, redirectTo) {
      const d = await call("/auth/v1/admin/generate_link", { headers: adminHeaders, body: { type: "recovery", email, redirect_to: redirectTo } });
      return d.action_link || d.properties && d.properties.action_link;
    },
    async updateUser(userId, attrs) {
      await call(`/auth/v1/admin/users/${userId}`, { method: "PUT", headers: adminHeaders, body: attrs });
    },
    async deleteUser(userId) {
      await call(`/auth/v1/admin/users/${userId}`, { method: "DELETE", headers: adminHeaders });
    },
    // -------------------------------------------------------------- Storage
    async upload(path, bytes, contentType) {
      let res;
      try {
        res = await fetch(`${base}/storage/v1/object/images/${path}`, {
          method: "POST",
          headers: { ...serviceAuth, "Content-Type": contentType, "x-upsert": "false", "cache-control": "604800" },
          body: bytes
        });
      } catch {
        throw new HttpError(502, "Le stockage des images est injoignable.", "STORAGE_UNAVAILABLE");
      }
      if (!res.ok) throw new HttpError(502, "Le t\xE9l\xE9versement de l\u2019image a \xE9chou\xE9.", "STORAGE_ERROR");
      return `${base}/storage/v1/object/public/images/${path}`;
    },
    async remove(path) {
      await fetch(`${base}/storage/v1/object/images`, {
        method: "DELETE",
        headers: adminHeaders,
        body: JSON.stringify({ prefixes: [path] })
      }).catch(() => {
      });
    },
    /** Chemin de stockage a partir d'une URL publique de ce projet (sinon null). */
    pathFromUrl(url) {
      const prefix = `${base}/storage/v1/object/public/images/`;
      return url && url.startsWith(prefix) ? url.slice(prefix.length) : null;
    }
  };
}

// src/services/audit.js
var clientIp = (c) => c.req.header("x-nf-client-connection-ip") || c.req.header("x-forwarded-for")?.split(",")[0].trim() || null;
var ua = (c) => (c.req.header("user-agent") || "").slice(0, 300) || null;
async function logAdmin(c, action, targetType = null, targetId = null, details = null) {
  const db = c.get("db");
  await db.query(
    "insert into admin_logs (admin_id, action, target_type, target_id, details, ip) values ($1, $2, $3, $4, $5::jsonb, $6)",
    [
      c.get("user")?.id || null,
      action,
      targetType,
      targetId === null ? null : String(targetId),
      details ? JSON.stringify(details).slice(0, 2e3) : null,
      clientIp(c)
    ]
  );
}
async function listAdminLogs(db, { limit = 100, offset = 0, targetType, targetId } = {}) {
  const where = ["true"];
  const params = [];
  if (targetType) {
    params.push(targetType);
    where.push(`l.target_type = $${params.length}`);
  }
  if (targetId) {
    params.push(String(targetId));
    where.push(`l.target_id = $${params.length}`);
  }
  params.push(limit, offset);
  return db.query(
    `select l.*, p.username as admin_username from admin_logs l left join profiles p on p.id = l.admin_id
     where ${where.join(" and ")} order by l.id desc limit $${params.length - 1} offset $${params.length}`,
    params
  );
}
var PREF_FOR_TYPE = {
  order_created: "notif_orders",
  order_status: "notif_orders",
  seller_sale: "notif_seller",
  favorite_price: "notif_favorites",
  favorite_stock: "notif_favorites"
};
async function notify(db, userId, { type, title, body = null, link = null }) {
  if (!userId) return;
  const pref = PREF_FOR_TYPE[type];
  if (pref) {
    const [p] = await db.query(`select ${pref} as on_ from user_preferences where user_id = $1`, [userId]);
    if (p && !p.on_) return;
  }
  await db.query("insert into notifications (user_id, type, title, body, link) values ($1, $2, $3, $4, $5)", [userId, type, title, body, link]);
}
async function notifyFavoriteWatchers(db, before, after) {
  if (!before || !after || after.status !== "active") return;
  const priceDrop = after.price < before.price;
  const backInStock = before.stock === 0 && after.stock > 0;
  if (!priceDrop && !backInStock) return;
  const watchers = await db.query("select user_id from favorites where product_id = $1", [after.id]);
  for (const { user_id } of watchers) {
    if (priceDrop) {
      await notify(db, user_id, {
        type: "favorite_price",
        title: `Baisse de prix : ${after.title}`,
        body: `${before.price.toLocaleString("fr-FR")} \u2192 ${after.price.toLocaleString("fr-FR")} FCFA`,
        link: `#/product/${after.id}`
      });
    } else {
      await notify(db, user_id, { type: "favorite_stock", title: `De retour en stock : ${after.title}`, link: `#/product/${after.id}` });
    }
  }
}
async function recordLogin(c, userId, success, reason = null) {
  const db = c.get("db");
  await db.query(
    "insert into login_events (user_id, success, reason, ip, user_agent) values ($1, $2, $3, $4, $5)",
    [userId, success, reason, clientIp(c), ua(c)]
  );
  await db.query(
    `delete from login_events where user_id = $1 and id not in (select id from login_events where user_id = $1 order by id desc limit 50)`,
    [userId]
  );
}
var securityAlert = (db, userId, title, body = null) => notify(db, userId, { type: "security", title, body, link: "#/settings/security" });
async function onSuccessfulLogin(c, userId) {
  const db = c.get("db");
  const agent = ua(c);
  const [seen] = await db.query("select 1 from login_events where user_id = $1 and success and user_agent is not distinct from $2 limit 1", [userId, agent]);
  const [any] = await db.query("select 1 from login_events where user_id = $1 and success limit 1", [userId]);
  await recordLogin(c, userId, true);
  if (!seen && any) {
    await securityAlert(
      db,
      userId,
      "Nouvelle connexion \xE0 votre compte",
      `Appareil : ${agent || "inconnu"}. Si ce n\u2019\xE9tait pas vous, changez votre mot de passe et d\xE9connectez les autres appareils.`
    );
  }
}

// src/routes/auth.js
var MAX_FAILED = 5;
var LOCK_MINUTES = 15;
var PASSWORD_RULE = v.string({ min: 8, max: 72, trim: false });
async function mePayload(db, user) {
  return {
    user: toPublicUser(user),
    preferences: publicPreferences(await getPreferences(db, user.id)),
    favoriteIds: await favoriteIds(db, user.id)
  };
}
var siteUrl = (c) => String(c.env.PUBLIC_URL || new URL(c.req.url).origin).replace(/\/$/, "");
function authFailure(e) {
  if (!(e instanceof AuthError)) throw e;
  const code = e.code;
  if (code === "user_already_exists" || code === "email_exists") return new HttpError(409, "Un compte existe d\xE9j\xE0 avec cette adresse.", "ALREADY_EXISTS", { email: "Un compte existe d\xE9j\xE0 avec cette adresse." });
  if (code === "weak_password") return badRequest("Mot de passe trop faible.", { password: "Choisissez un mot de passe plus long et plus vari\xE9." });
  if (code === "email_address_invalid" || code === "validation_failed") return badRequest("Adresse e-mail refus\xE9e.", { email: "Adresse e-mail invalide." });
  if (code.includes("rate_limit")) return new HttpError(429, "Trop de demandes. R\xE9essayez dans quelques minutes.", "RATE_LIMITED");
  if (code === "email_not_confirmed") return new HttpError(403, "Confirmez d\u2019abord votre adresse e-mail gr\xE2ce au lien re\xE7u par e-mail.", "EMAIL_NOT_CONFIRMED");
  if (code === "signup_disabled") return new HttpError(403, "Les inscriptions sont ferm\xE9es pour le moment.", "SIGNUP_DISABLED");
  return new HttpError(502, "Le service d\u2019authentification a refus\xE9 la demande. R\xE9essayez.", "AUTH_ERROR");
}
var auth = new Hono2();
auth.post("/register", rateLimit({ windowMs: 36e5, max: 15 }), async (c) => {
  const db = c.get("db");
  const data = validate(await readJson(c), {
    username: v.string({ min: 3, max: 30, pattern: USERNAME_RE, label: "3 \xE0 30 caract\xE8res : lettres, chiffres, point, tiret ou tiret bas." }),
    email: v.string({ max: 254, pattern: EMAIL_RE, label: "Adresse e-mail invalide.", lower: true }),
    password: PASSWORD_RULE,
    phone: v.string({ max: 20, pattern: PHONE_RE, optional: true, label: "Num\xE9ro invalide (8 \xE0 20 chiffres)." }),
    accountType: v.string({ oneOf: ["buyer", "seller"], optional: true }),
    shopName: v.string({ min: 2, max: 80, optional: true }),
    shopDescription: v.string({ max: 1e3, optional: true })
  });
  const wantsShop = data.accountType === "seller";
  if (wantsShop && !data.shopName) throw badRequest("Indiquez le nom de votre boutique.", { shopName: "Nom de boutique requis (2 caract\xE8res minimum)." });
  const fields = {};
  const [u1] = await db.query("select 1 from profiles where lower(username) = lower($1)", [data.username]);
  if (u1) fields.username = "Ce nom d\u2019utilisateur est d\xE9j\xE0 pris.";
  const [u2] = await db.query("select 1 from profiles where lower(email) = $1", [data.email]);
  if (u2) fields.email = "Un compte existe d\xE9j\xE0 avec cette adresse.";
  if (Object.keys(fields).length) throw new HttpError(409, "Compte d\xE9j\xE0 existant.", "ALREADY_EXISTS", fields);
  const supa = c.get("auth")();
  let res;
  try {
    res = await supa.signUp(data.email, data.password, `${siteUrl(c)}/`);
  } catch (e) {
    throw authFailure(e);
  }
  try {
    await db.tx(async (tx) => {
      await tx.query(
        "insert into profiles (id, username, email, phone, role, seller_status, shop_name, shop_description) values ($1, $2, $3, $4, $5, $6, $7, $8)",
        [res.userId, data.username, data.email, data.phone || null, "buyer", wantsShop ? "pending" : "none", wantsShop ? data.shopName : null, wantsShop ? data.shopDescription || null : null]
      );
      await tx.query("insert into user_preferences (user_id) values ($1) on conflict do nothing", [res.userId]);
    });
  } catch (e) {
    await supa.deleteUser(res.userId).catch(() => {
    });
    if (e && e.code === "23505") throw new HttpError(409, "Compte d\xE9j\xE0 existant.", "ALREADY_EXISTS", { username: "Ce nom d\u2019utilisateur est d\xE9j\xE0 pris." });
    throw e;
  }
  if (wantsShop) {
    for (const a of await db.query("select id from profiles where role = 'admin' and status = 'active'")) {
      await notify(db, a.id, { type: "seller", title: "Nouvelle demande vendeur", body: `${data.username} \u2013 boutique \xAB ${data.shopName} \xBB`, link: "#/admin?tab=users&sellerStatus=pending" });
    }
  }
  if (!res.session) {
    return c.json({ ok: true, needsConfirmation: true, message: "Compte cr\xE9\xE9. Ouvrez l\u2019e-mail de confirmation que nous venons de vous envoyer pour activer votre compte." }, 201);
  }
  setSessionCookies(c, res.session);
  await onSuccessfulLogin(c, res.userId);
  return c.json({ ok: true, ...await mePayload(db, await getProfile(db, res.userId)) }, 201);
});
auth.post("/login", rateLimit({ windowMs: 9e5, max: 30 }), async (c) => {
  const db = c.get("db");
  const { identifier, password } = validate(await readJson(c), {
    identifier: v.string({ max: 254 }),
    password: v.string({ max: 200, trim: false })
  });
  const invalid = new HttpError(401, "Identifiant ou mot de passe incorrect.", "INVALID_CREDENTIALS");
  const profile = await findByIdentifier(db, identifier);
  if (!profile || !profile.email) throw invalid;
  if (profile.locked_until && new Date(profile.locked_until) > /* @__PURE__ */ new Date()) {
    await recordLogin(c, profile.id, false, "locked");
    throw new HttpError(429, `Trop de tentatives \xE9chou\xE9es. R\xE9essayez dans ${LOCK_MINUTES} minutes.`, "ACCOUNT_LOCKED");
  }
  const supa = c.get("auth")();
  let res;
  try {
    res = await supa.signIn(profile.email, password);
  } catch (e) {
    if (e instanceof AuthError && (e.code === "invalid_credentials" || e.code === "invalid_grant" || e.status === 400)) {
      if (e.code === "email_not_confirmed") throw authFailure(e);
      await recordLogin(c, profile.id, false, "password");
      const [p] = await db.query("update profiles set failed_logins = failed_logins + 1 where id = $1 returning failed_logins", [profile.id]);
      if (p.failed_logins >= MAX_FAILED) {
        await db.query(`update profiles set failed_logins = 0, locked_until = now() + interval '${LOCK_MINUTES} minutes' where id = $1`, [profile.id]);
        await securityAlert(db, profile.id, "Compte verrouill\xE9 temporairement", `${MAX_FAILED} tentatives de connexion \xE9chou\xE9es. Si ce n\u2019\xE9tait pas vous, changez votre mot de passe.`);
      }
      throw invalid;
    }
    throw authFailure(e);
  }
  const claims = await supa.verify(res.session.accessToken);
  const fresh = await getProfile(db, profile.id);
  const stillSuspended = fresh.status === "suspended" && (!fresh.suspended_until || new Date(fresh.suspended_until) > /* @__PURE__ */ new Date());
  if (fresh.status === "banned" || stillSuspended) {
    if (claims && claims.session_id) await db.query("delete from auth.sessions where id = $1", [claims.session_id]);
    await recordLogin(c, profile.id, false, fresh.status);
    throw blockedError({ status: fresh.status, reason: fresh.status_reason, until: fresh.suspended_until });
  }
  if (fresh.status === "suspended") await db.query("update profiles set status = 'active', status_reason = null, suspended_until = null where id = $1", [profile.id]);
  await db.query("update profiles set failed_logins = 0, locked_until = null, last_login_at = now() where id = $1", [profile.id]);
  await onSuccessfulLogin(c, profile.id);
  setSessionCookies(c, res.session);
  return c.json({ ok: true, ...await mePayload(db, await getProfile(db, profile.id)) });
});
auth.post("/logout", async (c) => {
  if (c.get("sessionId")) await c.get("db").query("delete from auth.sessions where id = $1", [c.get("sessionId")]);
  clearSessionCookies(c);
  return c.json({ ok: true });
});
auth.get("/me", async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ ok: true, user: null, blocked: c.get("blocked") || null });
  return c.json({ ok: true, ...await mePayload(c.get("db"), user) });
});
auth.post("/session", rateLimit({ windowMs: 9e5, max: 30 }), async (c) => {
  const db = c.get("db");
  const { accessToken, refreshToken } = validate(await readJson(c), {
    accessToken: v.string({ min: 20, max: 4e3, trim: false }),
    refreshToken: v.string({ min: 5, max: 400, trim: false })
  });
  const claims = await c.get("auth")().verify(accessToken);
  if (!claims) throw conflict("Lien invalide ou expir\xE9.", "INVALID_TOKEN");
  const user = await getProfile(db, claims.sub);
  if (!user) throw conflict("Compte introuvable.", "INVALID_TOKEN");
  if (user.status !== "active") throw blockedError({ status: user.status, reason: user.status_reason, until: user.suspended_until });
  setSessionCookies(c, { accessToken, refreshToken, expiresIn: Math.max(60, (claims.exp || 0) - Math.floor(Date.now() / 1e3)) });
  await onSuccessfulLogin(c, user.id);
  return c.json({ ok: true, ...await mePayload(db, user) });
});
auth.post("/forgot", rateLimit({ windowMs: 36e5, max: 8 }), async (c) => {
  const { identifier } = validate(await readJson(c), { identifier: v.string({ max: 254 }) });
  const user = await findByIdentifier(c.get("db"), identifier);
  if (user && user.email && user.status !== "banned") {
    try {
      await c.get("auth")().sendRecovery(user.email, `${siteUrl(c)}/`);
    } catch (e) {
      console.error("[auth/forgot] envoi refuse :", e.code || e.message);
    }
  }
  return c.json({ ok: true, emailDelivery: true, message: "Si un compte correspond, un e-mail de r\xE9initialisation vient d\u2019\xEAtre envoy\xE9. Pensez \xE0 v\xE9rifier les ind\xE9sirables." });
});
auth.post("/reset", rateLimit({ windowMs: 9e5, max: 10 }), async (c) => {
  const db = c.get("db");
  const { token, password } = validate(await readJson(c), {
    token: v.string({ min: 20, max: 4e3, trim: false }),
    password: PASSWORD_RULE
  });
  const supa = c.get("auth")();
  const claims = await supa.verify(token);
  if (!claims || !claims.sub) throw conflict("Lien invalide ou expir\xE9. Demandez un nouveau lien.", "INVALID_TOKEN");
  const user = await getProfile(db, claims.sub);
  if (!user || user.status === "banned") throw conflict("Lien invalide ou expir\xE9.", "INVALID_TOKEN");
  try {
    await supa.updateUser(user.id, { password });
  } catch (e) {
    throw authFailure(e);
  }
  await db.query("delete from auth.sessions where user_id = $1", [user.id]);
  await db.query("update profiles set failed_logins = 0, locked_until = null where id = $1", [user.id]);
  await securityAlert(db, user.id, "Mot de passe r\xE9initialis\xE9", "Votre mot de passe a \xE9t\xE9 modifi\xE9 via un lien de r\xE9initialisation. Tous vos appareils ont \xE9t\xE9 d\xE9connect\xE9s.");
  clearSessionCookies(c);
  return c.json({ ok: true, message: "Mot de passe modifi\xE9. Vous pouvez vous connecter." });
});

// src/services/shipping.js
var MODES = {
  "avion-premium": {
    label: "Avion Premium (Express) \u2013 3 \xE0 7 jours",
    perKg: 25e3,
    phone: 5e4,
    computer: 1e5
  },
  "avion-economique": {
    label: "Avion \xC9conomique \u2013 10 \xE0 30 jours",
    perKg: 2e4,
    forbidsDevices: true
  },
  "bateau-economique": {
    label: "Bateau \xC9conomique \u2013 45 \xE0 60 jours",
    perCbm: (vol) => vol <= 0.9 ? 23e4 : 22e4,
    min: 23e3,
    phone: 3e4,
    computer: 4e4
  },
  "bateau-premium": {
    label: "Bateau Premium \u2013 30 \xE0 45 jours",
    perCbm: () => 24e4,
    min: 3e4,
    phone: 35e3,
    computer: 45e3
  }
};
var ShippingError = class extends Error {
};
function computeShipping(items, mode) {
  const cfg = MODES[mode];
  if (!cfg) throw new ShippingError("Mode de livraison inconnu.");
  let fee = 0;
  let ordinaryWeight = 0;
  let ordinaryVolume = 0;
  for (const it of items) {
    const qty = it.quantity || 1;
    const sub = it.subcategory || "ordinary";
    if (sub === "phone" || sub === "computer") {
      if (cfg.forbidsDevices) {
        throw new ShippingError("Le mode Avion \xC9conomique n\u2019accepte pas les t\xE9l\xE9phones ni les ordinateurs.");
      }
      fee += cfg[sub] * qty;
    } else {
      ordinaryWeight += (Number(it.weight) || 0) * qty;
      ordinaryVolume += (Number(it.length) || 0) * (Number(it.width) || 0) * (Number(it.height) || 0) / 1e6 * qty;
    }
  }
  const hasOrdinary = items.some((it) => !["phone", "computer"].includes(it.subcategory || "ordinary"));
  if (hasOrdinary) {
    if (cfg.perKg) {
      fee += cfg.perKg * ordinaryWeight;
    } else {
      fee += Math.max(cfg.min, cfg.perCbm(ordinaryVolume) * ordinaryVolume);
    }
  }
  return { fee: Math.round(fee), label: cfg.label };
}
function listModes() {
  return Object.entries(MODES).map(([id, m]) => ({ id, label: m.label, forbidsDevices: !!m.forbidsDevices }));
}

// src/services/images.js
var MAX_BYTES = 5 * 1024 * 1024;
var MAX_IMAGES_PER_PRODUCT = 8;
function sniff(bytes) {
  if (bytes.length > 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return { type: "image/jpeg", ext: "jpg" };
  if (bytes.length > 8 && bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71) return { type: "image/png", ext: "png" };
  if (bytes.length > 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return { type: "image/webp", ext: "webp" };
  return null;
}
async function readImages(c, max = 5) {
  const type = c.req.header("content-type") || "";
  if (!type.includes("multipart/form-data")) throw badRequest("Envoi de fichier attendu (multipart/form-data).");
  const len = Number(c.req.header("content-length") || 0);
  if (len > MAX_BYTES * max + 1e5) throw badRequest("Fichiers trop volumineux (5 Mo maximum par image).");
  const form = await c.req.formData();
  const files = form.getAll("images").filter((f) => f && typeof f === "object" && "arrayBuffer" in f).slice(0, max);
  if (!files.length) throw badRequest('Aucune image re\xE7ue (champ "images").');
  const out = [];
  for (const f of files) {
    if (f.size > MAX_BYTES) throw badRequest("Fichier trop volumineux (5 Mo maximum).");
    const bytes = new Uint8Array(await f.arrayBuffer());
    const kind = sniff(bytes);
    if (!kind) throw badRequest("Formats accept\xE9s : JPEG, PNG, WebP.");
    out.push({ bytes, ...kind });
  }
  return out;
}
function randomName(prefix, ext) {
  const rnd = [...crypto.getRandomValues(new Uint8Array(16))].map((b2) => b2.toString(16).padStart(2, "0")).join("");
  return `${prefix}/${rnd}.${ext}`;
}

// src/services/orders.js
var STATUS_LABELS = {
  pending_payment: "En attente de paiement",
  paid: "Pay\xE9e",
  processing: "En pr\xE9paration",
  shipped: "Exp\xE9di\xE9e",
  delivered: "Livr\xE9e",
  cancelled: "Annul\xE9e"
};
var TRANSITIONS = {
  pending_payment: ["paid", "cancelled"],
  paid: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: []
};
function reference() {
  const d = /* @__PURE__ */ new Date();
  const date = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
  const rnd = [...crypto.getRandomValues(new Uint8Array(4))].map((b2) => b2.toString(16).padStart(2, "0")).join("").toUpperCase();
  return `AP-${date}-${rnd}`;
}
async function cartLines(db, userId) {
  return db.query(
    `select c.product_id, c.quantity, p.title, p.price, p.old_price, p.image_url, p.stock, p.status,
            p.subcategory, p.weight, p.length, p.width, p.height, p.seller_id
     from cart_items c join products p on p.id = c.product_id where c.user_id = $1 order by c.added_at`,
    [userId]
  );
}
async function getOrder(db, orderId) {
  const [order] = await db.query("select * from orders where id = $1", [orderId]);
  if (!order) return null;
  order.items = await db.query("select * from order_items where order_id = $1 order by id", [orderId]);
  order.history = await db.query(
    `select h.from_status, h.to_status, h.source, h.note, h.created_at, u.username as changed_by_username
     from order_status_history h left join profiles u on u.id = h.changed_by where h.order_id = $1 order by h.id`,
    [orderId]
  );
  order.status_label = STATUS_LABELS[order.status];
  return order;
}
async function getOrderByReference(db, ref) {
  const [r] = await db.query("select id from orders where reference = $1", [ref]);
  return r ? getOrder(db, r.id) : null;
}
async function listForUser(db, userId) {
  const rows = await db.query(
    `select o.*, (select count(*)::int from order_items i where i.order_id = o.id) as item_count
     from orders o where o.user_id = $1 order by o.id desc`,
    [userId]
  );
  return rows.map((o) => ({ ...o, status_label: STATUS_LABELS[o.status] }));
}
async function listForSeller(db, sellerId) {
  const orders = await db.query(
    `select distinct o.id, o.reference, o.status, o.payment_status, o.delivery_mode, o.customer_name,
            o.customer_phone, o.delivery_address, o.created_at
     from orders o join order_items i on i.order_id = o.id where i.seller_id = $1 order by o.id desc`,
    [sellerId]
  );
  const out = [];
  for (const o of orders) {
    const items = await db.query("select product_id, title, unit_price, quantity from order_items where order_id = $1 and seller_id = $2", [o.id, sellerId]);
    const paid = o.payment_status === "paid";
    out.push({
      ...o,
      customer_name: paid ? o.customer_name : null,
      customer_phone: paid ? o.customer_phone : null,
      delivery_address: paid ? o.delivery_address : null,
      status_label: STATUS_LABELS[o.status],
      items,
      seller_total: items.reduce((s, it) => s + it.unit_price * it.quantity, 0)
    });
  }
  return out;
}
var like = (q) => `%${q.replace(/[%_\\]/g, (m) => "\\" + m)}%`;
async function adminList(db, { status, q = "", limit = 50, offset = 0 } = {}) {
  const where = ["true"];
  const params = [];
  if (status) {
    params.push(status);
    where.push(`o.status = $${params.length}`);
  }
  if (q) {
    params.push(like(q));
    const n = params.length;
    where.push(`(o.reference ilike $${n} or o.customer_name ilike $${n} or o.customer_phone ilike $${n} or u.username ilike $${n})`);
  }
  const base = `from orders o left join profiles u on u.id = o.user_id where ${where.join(" and ")}`;
  const [{ total }] = await db.query(`select count(*)::int as total ${base}`, params);
  const rows = await db.query(
    `select o.*, u.username, (select count(*)::int from order_items i where i.order_id = o.id) as item_count
     ${base} order by o.id desc limit $${params.length + 1} offset $${params.length + 2}`,
    [...params, limit, offset]
  );
  return { total, orders: rows.map((o) => ({ ...o, status_label: STATUS_LABELS[o.status] })) };
}
async function quote(db, userId, deliveryMode) {
  const lines = await cartLines(db, userId);
  const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
  let shipping = null;
  let shippingError = null;
  if (deliveryMode && lines.length) {
    try {
      shipping = computeShipping(lines, deliveryMode).fee;
    } catch (e) {
      if (e instanceof ShippingError) shippingError = e.message;
      else throw e;
    }
  }
  return { subtotal, shippingFee: shipping, shippingError, total: shipping === null ? null : subtotal + shipping };
}
async function createFromCart(db, user, { deliveryMode, customerName, customerPhone, deliveryAddress, notes, idempotencyKey }) {
  return db.tx(async (tx) => {
    await tx.query("select id from profiles where id = $1 for update", [user.id]);
    if (idempotencyKey) {
      const [existing] = await tx.query("select id from orders where user_id = $1 and idempotency_key = $2", [user.id, idempotencyKey]);
      if (existing) return { order: await getOrder(tx, existing.id), duplicate: true };
    }
    const lines = await cartLines(tx, user.id);
    if (!lines.length) throw badRequest("Votre panier est vide.");
    const problems = [];
    for (const l of lines) {
      if (l.status !== "active") problems.push(`\xAB ${l.title} \xBB n\u2019est plus disponible.`);
      else if (l.stock < l.quantity) problems.push(`Stock insuffisant pour \xAB ${l.title} \xBB (${l.stock} disponible(s)).`);
      if (l.seller_id && l.seller_id === user.id) problems.push(`Vous ne pouvez pas acheter votre propre produit \xAB ${l.title} \xBB.`);
    }
    if (problems.length) throw new HttpError(409, problems.join(" "), "CART_INVALID");
    let shipping;
    try {
      shipping = computeShipping(lines, deliveryMode);
    } catch (e) {
      if (e instanceof ShippingError) throw badRequest(e.message, { deliveryMode: e.message });
      throw e;
    }
    const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
    const total = subtotal + shipping.fee;
    for (const l of lines) {
      const r = await tx.query(
        `update products set stock = stock - $1, updated_at = now() where id = $2 and stock >= $1 and status = 'active' returning id`,
        [l.quantity, l.product_id]
      );
      if (r.length !== 1) throw conflict(`Stock insuffisant pour \xAB ${l.title} \xBB.`, "OUT_OF_STOCK");
    }
    const ref = reference();
    const [ins] = await tx.query(
      `insert into orders (reference, user_id, delivery_mode, subtotal, shipping_fee, total, customer_name, customer_phone,
         delivery_address, notes, idempotency_key) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) returning id`,
      [ref, user.id, deliveryMode, subtotal, shipping.fee, total, customerName, customerPhone, deliveryAddress || null, notes || null, idempotencyKey || null]
    );
    for (const l of lines) {
      await tx.query(
        `insert into order_items (order_id, product_id, seller_id, title, image_url, unit_price, quantity, subcategory)
         values ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [ins.id, l.product_id, l.seller_id, l.title, l.image_url, l.price, l.quantity, l.subcategory]
      );
    }
    await tx.query(
      `insert into order_status_history (order_id, to_status, changed_by, source, note) values ($1, 'pending_payment', $2, 'buyer', 'Commande cr\xE9\xE9e')`,
      [ins.id, user.id]
    );
    await tx.query("delete from cart_items where user_id = $1", [user.id]);
    await notify(tx, user.id, { type: "order_created", title: `Commande ${ref} enregistr\xE9e`, body: `Total : ${total.toLocaleString("fr-FR")} FCFA. En attente de paiement.`, link: `#/orders/${ins.id}` });
    return { order: await getOrder(tx, ins.id), duplicate: false };
  });
}
async function applyStatus(tx, order, toStatus, { by, source, note }) {
  if (!TRANSITIONS[order.status] || !TRANSITIONS[order.status].includes(toStatus)) {
    throw conflict(`Transition impossible : \xAB ${STATUS_LABELS[order.status]} \xBB \u2192 \xAB ${STATUS_LABELS[toStatus] || toStatus} \xBB.`, "INVALID_TRANSITION");
  }
  if (toStatus === "paid" && !["webhook", "admin_payment"].includes(source)) {
    throw conflict("Le paiement doit \xEAtre confirm\xE9 par le prestataire ou par un administrateur.", "PAYMENT_REQUIRED");
  }
  if (toStatus === "cancelled") {
    const items = await tx.query("select product_id, quantity from order_items where order_id = $1 and product_id is not null", [order.id]);
    for (const it of items) await tx.query("update products set stock = stock + $1, updated_at = now() where id = $2", [it.quantity, it.product_id]);
  }
  if (toStatus === "paid") {
    await tx.query("update orders set status = 'paid', payment_status = 'paid', paid_at = now(), updated_at = now() where id = $1", [order.id]);
    const sellers2 = await tx.query(
      "select seller_id, sum(unit_price * quantity)::float8 as amount, sum(quantity)::int as qty from order_items where order_id = $1 and seller_id is not null group by seller_id",
      [order.id]
    );
    for (const s of sellers2) {
      await notify(tx, s.seller_id, { type: "seller_sale", title: `Nouvelle vente pay\xE9e (${order.reference})`, body: `${s.qty} article(s) \u2013 ${s.amount.toLocaleString("fr-FR")} FCFA`, link: "#/seller" });
    }
  } else {
    await tx.query("update orders set status = $1, updated_at = now() where id = $2", [toStatus, order.id]);
  }
  await tx.query(
    "insert into order_status_history (order_id, from_status, to_status, changed_by, source, note) values ($1, $2, $3, $4, $5, $6)",
    [order.id, order.status, toStatus, by, source === "admin_payment" ? "admin" : source, note]
  );
  await notify(tx, order.user_id, { type: "order_status", title: `Commande ${order.reference} : ${STATUS_LABELS[toStatus]}`, body: note || null, link: `#/orders/${order.id}` });
}
async function changeStatus(db, orderId, toStatus, { by = null, source = "admin", note = null } = {}) {
  return db.tx(async (tx) => {
    const [order] = await tx.query("select * from orders where id = $1 for update", [orderId]);
    if (!order) throw notFound("Commande introuvable.");
    await applyStatus(tx, order, toStatus, { by, source, note });
    return getOrder(tx, orderId);
  });
}
async function markPaid(db, orderId, { provider, providerRef = null, amount, by = null, source = "webhook", note = null }) {
  return db.tx(async (tx) => {
    const [order] = await tx.query("select * from orders where id = $1 for update", [orderId]);
    if (!order) throw notFound("Commande introuvable.");
    if (order.payment_status === "paid") return { order: await getOrder(tx, orderId), alreadyPaid: true };
    if (order.status !== "pending_payment") throw conflict(`Commande \xAB ${STATUS_LABELS[order.status]} \xBB : paiement non applicable.`, "INVALID_TRANSITION");
    if (Number(amount) !== Number(order.total)) throw conflict(`Montant re\xE7u (${amount}) diff\xE9rent du total de la commande (${order.total}).`, "AMOUNT_MISMATCH");
    const [existing] = providerRef ? await tx.query("select id from payments where provider_ref = $1", [providerRef]) : [];
    if (existing) {
      await tx.query("update payments set status = 'succeeded', confirmed_by = $1, updated_at = now() where id = $2", [by, existing.id]);
    } else {
      await tx.query(
        "insert into payments (order_id, provider, provider_ref, amount, status, confirmed_by) values ($1, $2, $3, $4, 'succeeded', $5)",
        [orderId, provider, providerRef, amount, by]
      );
    }
    await applyStatus(tx, order, "paid", { by, source: source === "admin" ? "admin_payment" : "webhook", note });
    return { order: await getOrder(tx, orderId), alreadyPaid: false };
  });
}

// src/routes/account.js
var account = new Hono2();
account.use("*", requireAuth);
var sensitive = rateLimit({ windowMs: 9e5, max: 10, key: (c) => `u${c.get("user").id}` });
async function checkPassword(c, password) {
  const supa = c.get("auth")();
  const user = c.get("user");
  try {
    const { session } = await supa.signIn(user.email, password || "");
    const claims = await supa.verify(session.accessToken);
    if (claims && claims.session_id) await c.get("db").query("delete from auth.sessions where id = $1", [claims.session_id]);
  } catch (e) {
    if (e instanceof AuthError) throw new HttpError(401, "Mot de passe incorrect.", "INVALID_PASSWORD", { password: "Mot de passe incorrect." });
    throw e;
  }
}
account.get("/", async (c) => c.json({ ok: true, ...await mePayload(c.get("db"), c.get("user")) }));
account.patch("/profile", async (c) => {
  const body = await readJson(c);
  const data = validate(body, {
    firstName: v.string({ max: 60, optional: true }),
    lastName: v.string({ max: 60, optional: true }),
    phone: v.string({ max: 20, pattern: PHONE_RE, optional: true, label: "Num\xE9ro invalide (8 \xE0 20 chiffres)." }),
    preferredDelivery: v.string({ oneOf: listModes().map((m) => m.id), optional: true })
  });
  const map = { firstName: "first_name", lastName: "last_name", phone: "phone", preferredDelivery: "preferred_delivery" };
  const updates = {};
  for (const [k, col] of Object.entries(map)) {
    if (data[k] !== void 0) updates[col] = data[k];
    else if (body[k] === "") updates[col] = "";
  }
  const user = await updateProfile(c.get("db"), c.get("user").id, updates);
  return c.json({ ok: true, user: toPublicUser(user) });
});
account.patch("/email", sensitive, async (c) => {
  const db = c.get("db");
  const { email, password } = validate(await readJson(c), {
    email: v.string({ max: 254, pattern: EMAIL_RE, label: "Adresse e-mail invalide.", lower: true }),
    password: v.string({ max: 200, trim: false })
  });
  await checkPassword(c, password);
  const [taken] = await db.query("select 1 from profiles where lower(email) = $1 and id <> $2", [email, c.get("user").id]);
  if (taken) throw new HttpError(409, "Adresse d\xE9j\xE0 utilis\xE9e.", "ALREADY_EXISTS", { email: "Un compte existe d\xE9j\xE0 avec cette adresse." });
  try {
    await c.get("auth")().updateUser(c.get("user").id, { email, email_confirm: true });
  } catch (e) {
    if (e instanceof AuthError) throw new HttpError(409, "Adresse refus\xE9e par le service d\u2019authentification.", "EMAIL_REJECTED", { email: "Adresse refus\xE9e." });
    throw e;
  }
  const user = await updateProfile(db, c.get("user").id, { email });
  await securityAlert(db, user.id, "Adresse e-mail modifi\xE9e", `Nouvelle adresse : ${email}.`);
  return c.json({ ok: true, user: toPublicUser(user) });
});
account.post("/password", sensitive, async (c) => {
  const db = c.get("db");
  const { currentPassword, newPassword } = validate(await readJson(c), {
    currentPassword: v.string({ max: 200, trim: false }),
    newPassword: PASSWORD_RULE
  });
  await checkPassword(c, currentPassword);
  try {
    await c.get("auth")().updateUser(c.get("user").id, { password: newPassword });
  } catch (e) {
    if (e instanceof AuthError) throw badRequest("Mot de passe refus\xE9.", { newPassword: "Choisissez un mot de passe plus solide." });
    throw e;
  }
  const closed = await db.query("delete from auth.sessions where user_id = $1 and id <> $2 returning id", [c.get("user").id, c.get("sessionId")]);
  await securityAlert(db, c.get("user").id, "Mot de passe modifi\xE9", closed.length ? `${closed.length} autre(s) appareil(s) d\xE9connect\xE9(s).` : null);
  return c.json({ ok: true, message: "Mot de passe modifi\xE9.", otherSessionsClosed: closed.length });
});
var PREFS = {
  theme: ["theme", v.string({ oneOf: ["dark", "light", "system"], optional: true }), "dark"],
  accent: ["accent", v.string({ oneOf: ["ocean", "emerald", "rose", "purple", "amber", "pearl"], optional: true }), "ocean"],
  textSize: ["text_size", v.string({ oneOf: ["normal", "large", "xlarge"], optional: true }), "normal"],
  highContrast: ["high_contrast", v.bool({ optional: true }), false],
  reduceMotion: ["reduce_motion", v.string({ oneOf: ["system", "on", "off"], optional: true }), "system"],
  navLabels: ["nav_labels", v.bool({ optional: true }), true],
  dateFormat: ["date_format", v.string({ oneOf: ["short", "long"], optional: true }), "short"],
  timezone: ["timezone", v.string({ oneOf: ["Africa/Abidjan", "Africa/Dakar", "Africa/Lagos", "Europe/Paris", "UTC"], optional: true }), "Africa/Abidjan"],
  notifOrders: ["notif_orders", v.bool({ optional: true }), true],
  notifSeller: ["notif_seller", v.bool({ optional: true }), true],
  notifFavorites: ["notif_favorites", v.bool({ optional: true }), true],
  notifPromos: ["notif_promos", v.bool({ optional: true }), false],
  personalization: ["personalization", v.bool({ optional: true }), true]
};
account.get("/preferences", async (c) => c.json({ ok: true, preferences: publicPreferences(await getPreferences(c.get("db"), c.get("user").id)) }));
account.put("/preferences", async (c) => {
  const data = validate(await readJson(c), Object.fromEntries(Object.entries(PREFS).map(([k, [, r]]) => [k, r])));
  const updates = {};
  for (const [k, [col]] of Object.entries(PREFS)) if (data[k] !== void 0) updates[col] = data[k];
  return c.json({ ok: true, preferences: publicPreferences(await updatePreferences(c.get("db"), c.get("user").id, updates)) });
});
account.post("/preferences/reset-display", async (c) => {
  const updates = {};
  for (const k of ["theme", "accent", "textSize", "highContrast", "reduceMotion", "navLabels", "dateFormat", "timezone"]) updates[PREFS[k][0]] = PREFS[k][2];
  return c.json({ ok: true, preferences: publicPreferences(await updatePreferences(c.get("db"), c.get("user").id, updates)) });
});
account.get("/sessions", async (c) => {
  const rows = await c.get("db").query(
    `select id::text as id, user_agent, ip::text as ip, created_at, coalesce(updated_at, created_at) as last_seen_at
     from auth.sessions where user_id = $1 order by coalesce(updated_at, created_at) desc`,
    [c.get("user").id]
  );
  return c.json({ ok: true, sessions: rows.map((s) => ({ id: s.id, userAgent: s.user_agent, ip: s.ip, createdAt: s.created_at, lastSeenAt: s.last_seen_at, current: s.id === c.get("sessionId") })) });
});
account.delete("/sessions/:id", async (c) => {
  const id = parseUuid(c.req.param("id"));
  if (id === c.get("sessionId")) throw conflict("Utilisez \xAB Se d\xE9connecter \xBB pour fermer la session actuelle.");
  const r = await c.get("db").query("delete from auth.sessions where id = $1 and user_id = $2 returning id", [id, c.get("user").id]);
  if (!r.length) throw notFound("Session introuvable.");
  return c.json({ ok: true });
});
account.delete("/sessions", async (c) => {
  const r = await c.get("db").query("delete from auth.sessions where user_id = $1 and id <> $2 returning id", [c.get("user").id, c.get("sessionId")]);
  return c.json({ ok: true, closed: r.length });
});
account.get("/logins", async (c) => {
  const rows = await c.get("db").query("select id, success, reason, ip, user_agent, created_at from login_events where user_id = $1 order by id desc limit 20", [c.get("user").id]);
  return c.json({ ok: true, logins: rows });
});
account.post("/avatar", async (c) => {
  const [img] = await readImages(c, 1);
  const supa = c.get("auth")();
  const url = await supa.upload(randomName(`avatars/${c.get("user").id}`, img.ext), img.bytes, img.type);
  const old = c.get("user").avatar_url;
  const user = await updateProfile(c.get("db"), c.get("user").id, { avatar_url: url });
  const oldPath = supa.pathFromUrl(old);
  if (oldPath) await supa.remove(oldPath);
  return c.json({ ok: true, user: toPublicUser(user) });
});
account.delete("/avatar", async (c) => {
  const supa = c.get("auth")();
  const oldPath = supa.pathFromUrl(c.get("user").avatar_url);
  const user = await updateProfile(c.get("db"), c.get("user").id, { avatar_url: "" });
  if (oldPath) await supa.remove(oldPath);
  return c.json({ ok: true, user: toPublicUser(user) });
});
var addressSchema = {
  label: v.string({ min: 1, max: 40 }),
  recipient: v.string({ min: 2, max: 100 }),
  phone: v.string({ max: 20, pattern: PHONE_RE, label: "Num\xE9ro invalide (8 \xE0 20 chiffres)." }),
  line: v.string({ min: 3, max: 300 }),
  city: v.string({ min: 2, max: 100 }),
  isDefault: v.bool({ optional: true })
};
var listAddresses = (db, uid2) => db.query("select id, label, recipient, phone, line, city, is_default from addresses where user_id = $1 order by is_default desc, id", [uid2]);
var setDefault = (db, uid2, id) => db.query("update addresses set is_default = (id = $1) where user_id = $2", [id, uid2]);
async function ownAddress(c) {
  const id = parseId(c.req.param("id"));
  const [a] = await c.get("db").query("select * from addresses where id = $1 and user_id = $2", [id, c.get("user").id]);
  if (!a) throw notFound("Adresse introuvable.");
  return a;
}
account.get("/addresses", async (c) => c.json({ ok: true, addresses: await listAddresses(c.get("db"), c.get("user").id) }));
account.post("/addresses", async (c) => {
  const db = c.get("db");
  const uid2 = c.get("user").id;
  const a = validate(await readJson(c), addressSchema);
  const [{ n }] = await db.query("select count(*)::int as n from addresses where user_id = $1", [uid2]);
  if (n >= 10) throw conflict("10 adresses maximum.");
  const [r] = await db.query(
    "insert into addresses (user_id, label, recipient, phone, line, city) values ($1, $2, $3, $4, $5, $6) returning id",
    [uid2, a.label, a.recipient, a.phone, a.line, a.city]
  );
  if (a.isDefault || n === 0) await setDefault(db, uid2, r.id);
  return c.json({ ok: true, addresses: await listAddresses(db, uid2) }, 201);
});
account.put("/addresses/:id", async (c) => {
  const db = c.get("db");
  const addr = await ownAddress(c);
  const a = validate(await readJson(c), addressSchema);
  await db.query(
    "update addresses set label = $1, recipient = $2, phone = $3, line = $4, city = $5 where id = $6",
    [a.label, a.recipient, a.phone, a.line, a.city, addr.id]
  );
  if (a.isDefault) await setDefault(db, c.get("user").id, addr.id);
  return c.json({ ok: true, addresses: await listAddresses(db, c.get("user").id) });
});
account.post("/addresses/:id/default", async (c) => {
  const addr = await ownAddress(c);
  await setDefault(c.get("db"), c.get("user").id, addr.id);
  return c.json({ ok: true, addresses: await listAddresses(c.get("db"), c.get("user").id) });
});
account.delete("/addresses/:id", async (c) => {
  const db = c.get("db");
  const addr = await ownAddress(c);
  await db.query("delete from addresses where id = $1", [addr.id]);
  if (addr.is_default) {
    const [next] = await db.query("select id from addresses where user_id = $1 order by id limit 1", [c.get("user").id]);
    if (next) await setDefault(db, c.get("user").id, next.id);
  }
  return c.json({ ok: true, addresses: await listAddresses(db, c.get("user").id) });
});
account.post("/seller-request", async (c) => {
  const data = validate(await readJson(c), {
    shopName: v.string({ min: 2, max: 80 }),
    shopDescription: v.string({ max: 1e3, optional: true })
  });
  const u = c.get("user");
  if (u.role === "admin") throw conflict("Un compte administrateur ne peut pas devenir vendeur.");
  if (u.seller_status === "approved") throw conflict("Votre espace vendeur est d\xE9j\xE0 actif.");
  if (u.seller_status === "pending") throw conflict("Votre demande est d\xE9j\xE0 en cours d\u2019examen.");
  if (u.seller_status === "revoked") throw conflict("Vos droits vendeur ont \xE9t\xE9 retir\xE9s. Contactez l\u2019administration.");
  const user = await updateProfile(c.get("db"), u.id, { seller_status: "pending", shop_name: data.shopName, shop_description: data.shopDescription || null });
  return c.json({ ok: true, user: toPublicUser(user), message: "Demande envoy\xE9e. Un administrateur va l\u2019examiner." });
});
account.get("/export", async (c) => {
  const db = c.get("db");
  const id = c.get("user").id;
  const orders = [];
  for (const o of await listForUser(db, id)) orders.push(await getOrder(db, o.id));
  const data = {
    exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
    account: toPublicUser(c.get("user")),
    preferences: publicPreferences(await getPreferences(db, id)),
    addresses: await listAddresses(db, id),
    favorites: await db.query("select p.title, f.created_at from favorites f join products p on p.id = f.product_id where f.user_id = $1", [id]),
    orders,
    logins: await db.query("select success, reason, ip, user_agent, created_at from login_events where user_id = $1 order by id desc", [id]),
    searches: await db.query("select query, created_at from search_history where user_id = $1 order by id desc", [id]),
    viewedProducts: await db.query("select product_title, viewed_at from viewed_products where user_id = $1 order by id desc", [id])
  };
  c.header("Content-Disposition", 'attachment; filename="azriel-paradise-mes-donnees.json"');
  return c.json(data);
});
async function deleteAccount(c, userId) {
  const db = c.get("db");
  await db.tx(async (tx) => {
    await tx.query("update products set status = 'removed', updated_at = now() where seller_id = $1", [userId]);
    await tx.query("update orders set customer_name = 'Client supprim\xE9', customer_phone = '-', delivery_address = null where user_id = $1", [userId]);
  });
  await c.get("auth")().deleteUser(userId);
  await db.query("delete from profiles where id = $1", [userId]);
}
account.delete("/", sensitive, async (c) => {
  const { password } = validate(await readJson(c), { password: v.string({ max: 200, trim: false }) });
  await checkPassword(c, password);
  if (c.get("user").role === "admin") throw conflict("Un compte administrateur ne peut pas \xEAtre supprim\xE9 depuis l\u2019interface.");
  await deleteAccount(c, c.get("user").id);
  clearSessionCookies(c);
  return c.json({ ok: true, message: "Votre compte a \xE9t\xE9 supprim\xE9." });
});
account.get("/notifications", async (c) => {
  const rows = await c.get("db").query("select id, type, title, body, link, read_at, created_at from notifications where user_id = $1 order by id desc limit 50", [c.get("user").id]);
  return c.json({ ok: true, notifications: rows, unread: rows.filter((n) => !n.read_at).length });
});
account.post("/notifications/read", async (c) => {
  await c.get("db").query("update notifications set read_at = now() where user_id = $1 and read_at is null", [c.get("user").id]);
  return c.json({ ok: true });
});
account.delete("/history", async (c) => {
  const db = c.get("db");
  await db.query("delete from search_history where user_id = $1", [c.get("user").id]);
  await db.query("delete from viewed_products where user_id = $1", [c.get("user").id]);
  return c.json({ ok: true });
});
account.post("/reports", rateLimit({ windowMs: 36e5, max: 10, key: (c) => `u${c.get("user").id}` }), async (c) => {
  const data = validate(await readJson(c), {
    category: v.string({ oneOf: ["bug", "order", "payment", "account", "seller", "other"] }),
    message: v.string({ min: 10, max: 2e3 }),
    page: v.string({ max: 200, optional: true })
  });
  await c.get("db").query("insert into reports (user_id, category, message, page) values ($1, $2, $3, $4)", [c.get("user").id, data.category, data.message, data.page || null]);
  return c.json({ ok: true, message: "Signalement envoy\xE9. L\u2019\xE9quipe vous r\xE9pondra par notification." }, 201);
});
account.get("/reports", async (c) => c.json({
  ok: true,
  reports: await c.get("db").query("select id, category, message, status, admin_note, created_at, resolved_at from reports where user_id = $1 order by id desc limit 20", [c.get("user").id])
}));

// src/routes/shop.js
var MAX_QTY = 99;
var favorites = new Hono2();
favorites.use("*", requireAuth);
favorites.get("/", async (c) => {
  const db = c.get("db");
  const products2 = [];
  for (const id of await favoriteIds(db, c.get("user").id)) {
    const p = await productById(db, id);
    if (p) products2.push({ ...p, available: p.status === "active" });
  }
  return c.json({ ok: true, products: products2, ids: products2.map((p) => p.id) });
});
favorites.post("/", async (c) => {
  const db = c.get("db");
  const { productId } = validate(await readJson(c), { productId: v.int({ min: 1, max: 2147483647 }) });
  if (!await publicProduct(db, productId)) throw notFound("Produit introuvable.");
  await db.query("insert into favorites (user_id, product_id) values ($1, $2) on conflict do nothing", [c.get("user").id, productId]);
  return c.json({ ok: true, ids: await favoriteIds(db, c.get("user").id) }, 201);
});
favorites.delete("/:productId", async (c) => {
  const db = c.get("db");
  await db.query("delete from favorites where user_id = $1 and product_id = $2", [c.get("user").id, parseId(c.req.param("productId"))]);
  return c.json({ ok: true, ids: await favoriteIds(db, c.get("user").id) });
});
favorites.delete("/", async (c) => {
  await c.get("db").query("delete from favorites where user_id = $1", [c.get("user").id]);
  return c.json({ ok: true, ids: [] });
});
var cart = new Hono2();
cart.use("*", requireAuth);
async function cartPayload(db, userId, deliveryMode) {
  const items = (await cartLines(db, userId)).map((l) => ({
    productId: l.product_id,
    title: l.title,
    price: l.price,
    oldPrice: l.old_price,
    imageUrl: l.image_url,
    quantity: l.quantity,
    stock: l.stock,
    available: l.status === "active" && l.stock >= l.quantity,
    lineTotal: l.price * l.quantity
  }));
  return { ok: true, items, count: items.reduce((s, i) => s + i.quantity, 0), quote: await quote(db, userId, deliveryMode) };
}
async function ensureBuyable(db, productId, user) {
  const p = await publicProduct(db, productId);
  if (!p) throw notFound("Produit introuvable ou indisponible.");
  if (p.seller_id && p.seller_id === user.id) throw forbidden("Vous ne pouvez pas acheter votre propre produit.");
  return p;
}
var addQty = (db, uid2, pid, qty) => db.query(
  `insert into cart_items (user_id, product_id, quantity) values ($1, $2, $3)
   on conflict (user_id, product_id) do update set quantity = least(${MAX_QTY}, cart_items.quantity + excluded.quantity)`,
  [uid2, pid, Math.min(MAX_QTY, qty)]
);
cart.get("/", async (c) => {
  const mode = c.req.query("deliveryMode");
  return c.json(await cartPayload(c.get("db"), c.get("user").id, typeof mode === "string" && mode ? mode : void 0));
});
cart.post("/items", async (c) => {
  const db = c.get("db");
  const { productId, quantity } = validate(await readJson(c), {
    productId: v.int({ min: 1, max: 2147483647 }),
    quantity: v.int({ min: 1, max: MAX_QTY, optional: true })
  });
  const p = await ensureBuyable(db, productId, c.get("user"));
  if (p.stock < 1) throw conflict("Ce produit est en rupture de stock.", "OUT_OF_STOCK");
  await addQty(db, c.get("user").id, productId, quantity || 1);
  return c.json(await cartPayload(db, c.get("user").id), 201);
});
cart.put("/items/:productId", async (c) => {
  const db = c.get("db");
  const productId = parseId(c.req.param("productId"));
  const { quantity } = validate(await readJson(c), { quantity: v.int({ min: 1, max: MAX_QTY }) });
  await ensureBuyable(db, productId, c.get("user"));
  await db.query(
    `insert into cart_items (user_id, product_id, quantity) values ($1, $2, $3)
     on conflict (user_id, product_id) do update set quantity = excluded.quantity`,
    [c.get("user").id, productId, quantity]
  );
  return c.json(await cartPayload(db, c.get("user").id));
});
cart.delete("/items/:productId", async (c) => {
  const db = c.get("db");
  await db.query("delete from cart_items where user_id = $1 and product_id = $2", [c.get("user").id, parseId(c.req.param("productId"))]);
  return c.json(await cartPayload(db, c.get("user").id));
});
cart.delete("/", async (c) => {
  await c.get("db").query("delete from cart_items where user_id = $1", [c.get("user").id]);
  return c.json(await cartPayload(c.get("db"), c.get("user").id));
});
cart.post("/merge", async (c) => {
  const db = c.get("db");
  const body = await readJson(c);
  if (!Array.isArray(body.items)) throw badRequest("items doit \xEAtre une liste.");
  let merged = 0;
  for (const raw2 of body.items.slice(0, 50)) {
    const productId = Number(raw2 && raw2.productId);
    const quantity = Number(raw2 && raw2.quantity);
    if (!Number.isInteger(productId) || productId < 1 || !Number.isInteger(quantity) || quantity < 1) continue;
    const p = await publicProduct(db, productId);
    if (!p || p.stock < 1 || p.seller_id === c.get("user").id) continue;
    await addQty(db, c.get("user").id, productId, quantity);
    merged += 1;
  }
  return c.json({ ...await cartPayload(db, c.get("user").id), merged });
});
var ordersRoute = new Hono2();
ordersRoute.get("/shipping-modes", (c) => c.json({ ok: true, modes: listModes() }));
ordersRoute.use("*", requireAuth);
ordersRoute.post("/", rateLimit({ windowMs: 6e5, max: 20, key: (c) => `u${c.get("user").id}` }), async (c) => {
  const data = validate(await readJson(c), {
    deliveryMode: v.string({ oneOf: listModes().map((m) => m.id) }),
    customerName: v.string({ min: 2, max: 100 }),
    customerPhone: v.string({ pattern: PHONE_RE, max: 20, label: "Num\xE9ro invalide (8 \xE0 20 chiffres)." }),
    deliveryAddress: v.string({ max: 300, optional: true }),
    notes: v.string({ max: 500, optional: true })
  });
  const key = c.req.header("Idempotency-Key");
  const idempotencyKey = key && /^[A-Za-z0-9_-]{8,80}$/.test(key) ? key : null;
  const { order, duplicate } = await createFromCart(c.get("db"), c.get("user"), { ...data, idempotencyKey });
  return c.json({ ok: true, order, duplicate }, duplicate ? 200 : 201);
});
ordersRoute.get("/", async (c) => c.json({ ok: true, orders: await listForUser(c.get("db"), c.get("user").id) }));
async function ownOrder(c) {
  const order = await getOrder(c.get("db"), parseId(c.req.param("id")));
  if (!order || order.user_id !== c.get("user").id) throw notFound("Commande introuvable.");
  return order;
}
ordersRoute.get("/:id", async (c) => c.json({ ok: true, order: await ownOrder(c) }));
ordersRoute.post("/:id/cancel", async (c) => {
  const order = await ownOrder(c);
  if (order.status !== "pending_payment") throw conflict("Seule une commande en attente de paiement peut \xEAtre annul\xE9e. Contactez le support.");
  const updated = await changeStatus(c.get("db"), order.id, "cancelled", { by: c.get("user").id, source: "buyer", note: "Annul\xE9e par le client" });
  return c.json({ ok: true, order: updated });
});

// src/services/wave.js
import { createHmac as createHmac2, timingSafeEqual as timingSafeEqual2 } from "node:crypto";
var TOLERANCE_SECONDS = 5 * 60;
var isApiConfigured = (env) => !!env.WAVE_API_KEY;
var manualInfo = (env) => ({
  mode: "manual",
  payUrl: env.WAVE_MERCHANT_LINK || null,
  whatsappNumber: env.WHATSAPP_NUMBER || "2250173176867"
});
async function createCheckout(env, order, { successUrl, errorUrl }) {
  const res = await fetch(`${env.WAVE_API_BASE || "https://api.wave.com"}/v1/checkout/sessions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.WAVE_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": `order-${order.reference}` },
    body: JSON.stringify({ amount: String(order.total), currency: "XOF", client_reference: order.reference, success_url: successUrl, error_url: errorUrl })
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Wave a refus\xE9 la cr\xE9ation du paiement : ${body.code || ""} ${body.message || res.status}`.trim());
  return { id: body.id, launchUrl: body.wave_launch_url };
}
function safeEqual(a, b2) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b2));
  return ba.length === bb.length && timingSafeEqual2(ba, bb);
}
function verifyWebhookSignature(rawBody, header, secret) {
  if (!secret || !header || !rawBody) return false;
  const parts = String(header).split(",").map((s) => s.trim());
  const timestamp = (parts.find((p) => p.startsWith("t=")) || "").slice(2);
  const signatures = parts.filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!timestamp || !signatures.length) return false;
  const age = Math.abs(Date.now() / 1e3 - Number(timestamp));
  if (!Number.isFinite(age) || age > TOLERANCE_SECONDS) return false;
  const expected = createHmac2("sha256", secret).update(timestamp + rawBody).digest("hex");
  return signatures.some((sig) => safeEqual(sig, expected));
}

// src/routes/payments.js
var payments = new Hono2();
payments.get("/config", (c) => c.json({
  ok: true,
  mode: isApiConfigured(c.env) ? "api" : "manual",
  manual: isApiConfigured(c.env) ? null : manualInfo(c.env)
}));
payments.post("/wave/checkout", requireAuth, async (c) => {
  const db = c.get("db");
  const { orderId } = validate(await readJson(c), { orderId: v.int({ min: 1, max: 2147483647 }) });
  const order = await getOrder(db, orderId);
  if (!order || order.user_id !== c.get("user").id) throw notFound("Commande introuvable.");
  if (order.status !== "pending_payment") throw conflict("Cette commande n\u2019est plus en attente de paiement.");
  if (!isApiConfigured(c.env)) {
    await db.query("update orders set payment_status = 'pending', updated_at = now() where id = $1 and payment_status = 'unpaid'", [order.id]);
    return c.json({ ok: true, ...manualInfo(c.env), reference: order.reference, total: order.total });
  }
  const [open] = await db.query("select checkout_url from payments where order_id = $1 and provider = 'wave' and status = 'pending' order by id desc limit 1", [order.id]);
  if (open && open.checkout_url) return c.json({ ok: true, mode: "api", launchUrl: open.checkout_url });
  let session;
  try {
    session = await createCheckout(c.env, order, {
      successUrl: `${siteUrl(c)}/#/orders/${order.id}?paiement=ok`,
      errorUrl: `${siteUrl(c)}/#/orders/${order.id}?paiement=erreur`
    });
  } catch (e) {
    console.error("[payments] Wave :", e.message);
    throw new HttpError(502, "Le service de paiement Wave est momentan\xE9ment indisponible. R\xE9essayez.", "PAYMENT_PROVIDER_ERROR");
  }
  await db.query(
    "insert into payments (order_id, provider, provider_ref, amount, status, checkout_url) values ($1, 'wave', $2, $3, 'pending', $4)",
    [order.id, session.id, order.total, session.launchUrl]
  );
  await db.query("update orders set payment_status = 'pending', updated_at = now() where id = $1", [order.id]);
  return c.json({ ok: true, mode: "api", launchUrl: session.launchUrl });
});
payments.post("/wave/webhook", async (c) => {
  const db = c.get("db");
  const raw2 = await c.req.text();
  if (!verifyWebhookSignature(raw2, c.req.header("Wave-Signature"), c.env.WAVE_WEBHOOK_SECRET)) {
    return c.json({ ok: false, error: "Signature invalide." }, 401);
  }
  let event;
  try {
    event = JSON.parse(raw2);
  } catch {
    return c.json({ ok: false, error: "JSON invalide." }, 400);
  }
  const data = event.data || {};
  const type = event.type || "";
  const order = data.client_reference ? await getOrderByReference(db, String(data.client_reference)) : null;
  if (!order) return c.json({ ok: true, ignored: "commande inconnue" });
  const summary = JSON.stringify({ type, id: data.id, payment_status: data.payment_status, amount: data.amount }).slice(0, 500);
  await db.query("update payments set last_event = $1, updated_at = now() where provider_ref = $2", [summary, data.id || ""]);
  try {
    if (type === "checkout.session.completed" && data.payment_status === "succeeded") {
      if (data.currency && data.currency !== "XOF") return c.json({ ok: true, ignored: "devise inattendue" });
      await markPaid(db, order.id, { provider: "wave", providerRef: data.id || null, amount: Number(data.amount), source: "webhook", note: "Paiement Wave confirm\xE9 (webhook sign\xE9)" });
    } else if (type === "checkout.session.payment_failed" || data.payment_status === "failed") {
      await db.query("update payments set status = 'failed', updated_at = now() where provider_ref = $1", [data.id || ""]);
      await db.query("update orders set payment_status = 'failed', updated_at = now() where id = $1 and payment_status <> 'paid'", [order.id]);
    }
  } catch (e) {
    console.error(`[payments] webhook non applique a ${order.reference} :`, e.message);
    return c.json({ ok: true, applied: false, reason: e.message });
  }
  return c.json({ ok: true });
});

// src/routes/seller.js
var seller = new Hono2();
seller.use("*", requireSeller);
function productSchema(partial, { allowStatus = true } = {}) {
  const opt = { optional: partial };
  const s = {
    title: v.string({ min: 3, max: 120, ...opt }),
    category: v.string({ max: 60, ...opt }),
    subcategory: v.string({ oneOf: ["ordinary", "phone", "computer", "restricted"], optional: true }),
    brand: v.string({ max: 60, optional: true }),
    price: v.int({ min: 100, max: 1e8, ...opt }),
    old_price: v.int({ min: 100, max: 1e8, optional: true }),
    is_promo: v.bool({ optional: true }),
    stock: v.int({ min: 0, max: 1e5, ...opt }),
    description: v.string({ max: 4e3, optional: true }),
    image_url: v.url({ optional: true }),
    weight: v.number({ min: 0, max: 1e3, optional: true }),
    length: v.number({ min: 0, max: 500, optional: true }),
    width: v.number({ min: 0, max: 500, optional: true }),
    height: v.number({ min: 0, max: 500, optional: true })
  };
  if (allowStatus) s.status = v.string({ oneOf: ["active", "hidden"], optional: true });
  return s;
}
async function checkProductData(db, data, existing = null) {
  if (data.category !== void 0 && !await categoryExists(db, data.category)) throw badRequest("Cat\xE9gorie inconnue.", { category: "Cat\xE9gorie inconnue." });
  const price = data.price ?? (existing && existing.price);
  if (data.old_price !== void 0 && data.old_price <= price) throw badRequest("L\u2019ancien prix doit \xEAtre sup\xE9rieur au prix actuel.", { old_price: "Doit \xEAtre sup\xE9rieur au prix." });
}
async function ownProduct(c) {
  const p = await productById(c.get("db"), parseId(c.req.param("id")));
  if (!p || p.seller_id !== c.get("user").id || p.status === "removed") throw notFound("Produit introuvable.");
  return p;
}
seller.get("/dashboard", async (c) => {
  const id = c.get("user").id;
  const [stats] = await c.get("db").query(
    `select
       (select count(*)::int from products where seller_id = $1 and status = 'active') as active_products,
       (select count(*)::int from products where seller_id = $1 and status in ('hidden','blocked')) as hidden_products,
       (select count(*)::int from products where seller_id = $1 and status = 'active' and stock = 0) as out_of_stock,
       (select count(distinct order_id)::int from order_items where seller_id = $1) as orders,
       (select coalesce(sum(i.unit_price * i.quantity), 0)::float8 from order_items i join orders o on o.id = i.order_id
          where i.seller_id = $1 and o.payment_status = 'paid' and o.status <> 'cancelled') as revenue_paid`,
    [id]
  );
  return c.json({ ok: true, stats, shop: { name: c.get("user").shop_name, description: c.get("user").shop_description } });
});
seller.patch("/profile", async (c) => {
  const body = await readJson(c);
  const data = validate(body, {
    shopName: v.string({ min: 2, max: 80, optional: true }),
    shopDescription: v.string({ max: 1e3, optional: true }),
    shopPhone: v.string({ max: 20, pattern: PHONE_RE, optional: true, label: "Num\xE9ro invalide." }),
    shopEmail: v.string({ max: 254, pattern: EMAIL_RE, optional: true, lower: true, label: "Adresse e-mail invalide." }),
    shopClosed: v.bool({ optional: true }),
    shopPreparationDays: v.int({ min: 0, max: 60, optional: true })
  });
  const map = { shopName: "shop_name", shopDescription: "shop_description", shopPhone: "shop_phone", shopEmail: "shop_email", shopClosed: "shop_closed", shopPreparationDays: "shop_preparation_days" };
  const updates = {};
  for (const [k, col] of Object.entries(map)) {
    if (data[k] !== void 0) updates[col] = data[k];
    else if (body[k] === "" && k !== "shopName") updates[col] = "";
  }
  return c.json({ ok: true, user: toPublicUser(await updateProfile(c.get("db"), c.get("user").id, updates)) });
});
seller.post("/logo", async (c) => {
  const [img] = await readImages(c, 1);
  const supa = c.get("auth")();
  const url = await supa.upload(randomName(`logos/${c.get("user").id}`, img.ext), img.bytes, img.type);
  const oldPath = supa.pathFromUrl(c.get("user").shop_logo_url);
  const user = await updateProfile(c.get("db"), c.get("user").id, { shop_logo_url: url });
  if (oldPath) await supa.remove(oldPath);
  return c.json({ ok: true, user: toPublicUser(user) });
});
seller.delete("/logo", async (c) => {
  const supa = c.get("auth")();
  const oldPath = supa.pathFromUrl(c.get("user").shop_logo_url);
  const user = await updateProfile(c.get("db"), c.get("user").id, { shop_logo_url: "" });
  if (oldPath) await supa.remove(oldPath);
  return c.json({ ok: true, user: toPublicUser(user) });
});
seller.get("/products", async (c) => c.json({ ok: true, products: await productsBySeller(c.get("db"), c.get("user").id) }));
seller.post("/products", async (c) => {
  const db = c.get("db");
  const data = validate(await readJson(c), productSchema(false));
  await checkProductData(db, data);
  const [dup] = await db.query("select 1 from products where lower(title) = lower($1)", [data.title]);
  if (dup) throw conflict("Un produit porte d\xE9j\xE0 ce titre. Choisissez un titre plus pr\xE9cis.");
  const product = await createProduct(db, data, c.get("user").id, c.get("user").shop_name || c.get("user").username);
  return c.json({ ok: true, product }, 201);
});
seller.patch("/products/:id", async (c) => {
  const db = c.get("db");
  const product = await ownProduct(c);
  const data = validate(await readJson(c), productSchema(true));
  await checkProductData(db, data, product);
  if (product.status === "blocked" && data.status) throw conflict("Ce produit a \xE9t\xE9 bloqu\xE9 par l\u2019administration et ne peut pas \xEAtre republi\xE9.");
  if (data.title) {
    const [dup] = await db.query("select 1 from products where lower(title) = lower($1) and id <> $2", [data.title, product.id]);
    if (dup) throw conflict("Un produit porte d\xE9j\xE0 ce titre.");
  }
  const updated = await updateProduct(db, product.id, data);
  await notifyFavoriteWatchers(db, product, updated);
  return c.json({ ok: true, product: updated });
});
seller.delete("/products/:id", async (c) => {
  const db = c.get("db");
  const product = await ownProduct(c);
  await db.query("update products set status = 'removed', updated_at = now() where id = $1", [product.id]);
  await db.query("delete from cart_items where product_id = $1", [product.id]);
  return c.json({ ok: true });
});
seller.post("/products/:id/images", async (c) => {
  const db = c.get("db");
  const product = await ownProduct(c);
  const files = await readImages(c, 5);
  const [{ n }] = await db.query("select count(*)::int as n from product_images where product_id = $1", [product.id]);
  if (n + files.length > MAX_IMAGES_PER_PRODUCT) throw badRequest(`${MAX_IMAGES_PER_PRODUCT} images maximum par produit.`);
  const supa = c.get("auth")();
  let pos = n;
  for (const f of files) {
    const path = randomName(`products/${product.id}`, f.ext);
    const url = await supa.upload(path, f.bytes, f.type);
    await db.query("insert into product_images (product_id, url, storage_path, position) values ($1, $2, $3, $4)", [product.id, url, path, pos++]);
  }
  await syncMainImage(db, product.id);
  return c.json({ ok: true, product: await productById(db, product.id) }, 201);
});
seller.delete("/products/:id/images/:imageId", async (c) => {
  const db = c.get("db");
  const product = await ownProduct(c);
  const [img] = await db.query("select * from product_images where id = $1 and product_id = $2", [parseId(c.req.param("imageId")), product.id]);
  if (!img) throw notFound("Image introuvable.");
  await db.query("delete from product_images where id = $1", [img.id]);
  await syncMainImage(db, product.id);
  if (img.storage_path) await c.get("auth")().remove(img.storage_path);
  return c.json({ ok: true, product: await productById(db, product.id) });
});
seller.get("/orders", async (c) => c.json({ ok: true, orders: await listForSeller(c.get("db"), c.get("user").id) }));

// src/routes/community.js
var PUBLIC_SELLER = `s.role in ('seller', 'admin') and s.seller_status = 'approved' and s.status = 'active' and not s.shop_closed`;
var like2 = (q) => `%${q.replace(/[%_\\]/g, (m) => "\\" + m)}%`;
var toPublicSeller = (s) => ({
  id: s.id,
  username: s.username,
  shopName: s.shop_name || s.username,
  description: s.shop_description || null,
  logoUrl: s.shop_logo_url || null,
  verified: !!s.shop_verified,
  productCount: Number(s.product_count || 0),
  since: s.created_at
});
async function publicSeller(db, id) {
  const [s] = await db.query(
    `select s.*, (select count(*) from products p where p.seller_id = s.id and p.status = 'active') as product_count
       from profiles s where s.id = $1 and ${PUBLIC_SELLER}`,
    [id]
  );
  return s || null;
}
var sellers = new Hono2();
sellers.get("/", async (c) => {
  const q = (c.req.query("q") || "").trim().slice(0, 100);
  const params = [];
  let where = PUBLIC_SELLER;
  if (q) {
    params.push(like2(q));
    where += ` and (s.shop_name ilike $1 or s.username ilike $1 or s.shop_description ilike $1)`;
  }
  const rows = await c.get("db").query(
    `select s.*, (select count(*) from products p where p.seller_id = s.id and p.status = 'active') as product_count
       from profiles s where ${where}
      order by s.shop_verified desc, product_count desc, lower(coalesce(s.shop_name, s.username)) limit 50`,
    params
  );
  return c.json({ ok: true, sellers: rows.map(toPublicSeller) });
});
sellers.get("/:id", async (c) => {
  const db = c.get("db");
  const s = await publicSeller(db, parseUuid(c.req.param("id")));
  if (!s) throw notFound("Boutique introuvable.");
  return c.json({ ok: true, seller: toPublicSeller(s), products: await publicProducts(db, " and p.seller_id = $1", [s.id]) });
});
var TEAM_NAME = "\xC9quipe Azriel Paradise";
var messages = new Hono2();
messages.use("*", requireAuth);
var sending = rateLimit({ windowMs: 6e5, max: 40, key: (c) => `u${c.get("user").id}` });
var bodySchema = { body: v.string({ min: 1, max: 2e3 }) };
async function ownConversation(c) {
  const [conv] = await c.get("db").query(
    "select * from conversations where id = $1 and (buyer_id = $2 or seller_id = $2)",
    [parseId(c.req.param("id")), c.get("user").id]
  );
  if (!conv) throw notFound("Conversation introuvable.");
  return conv;
}
async function addMessage(c, conv, text, { asTeam = false } = {}) {
  const db = c.get("db");
  const me = c.get("user");
  const [m] = await db.query(
    "insert into messages (conversation_id, sender_id, body) values ($1, $2, $3) returning id, sender_id, body, created_at",
    [conv.id, me.id, text]
  );
  const fromBuyerSide = !asTeam && conv.buyer_id === me.id;
  await db.query(`update conversations set last_message_at = now(), ${fromBuyerSide ? "buyer_read_at" : "seller_read_at"} = now() where id = $1`, [conv.id]);
  let to;
  if (conv.kind === "support") to = fromBuyerSide ? (await db.query("select id from profiles where role = 'admin' and status = 'active'")).map((r) => r.id) : [conv.buyer_id];
  else to = [fromBuyerSide ? conv.seller_id : conv.buyer_id];
  const sender = asTeam ? TEAM_NAME : conv.kind === "shop" && conv.seller_id === me.id ? me.shop_name || me.username : me.username;
  const link = conv.kind === "support" && fromBuyerSide ? `#/admin?tab=messages&c=${conv.id}` : `#/messages/${conv.id}`;
  for (const uid2 of to) {
    const [pending] = await db.query("select 1 from notifications where user_id = $1 and link = $2 and read_at is null", [uid2, link]);
    if (!pending) await notify(db, uid2, { type: "message", title: `Nouveau message de ${sender}`, body: text.slice(0, 120), link });
  }
  return m;
}
async function supportConversation(db, userId) {
  await db.query("insert into conversations (kind, buyer_id) values ('support', $1) on conflict (buyer_id) where kind = 'support' do nothing", [userId]);
  const [conv] = await db.query("select * from conversations where kind = 'support' and buyer_id = $1", [userId]);
  return conv;
}
messages.get("/", async (c) => {
  const me = c.get("user").id;
  const rows = await c.get("db").query(
    `select c.id, c.kind, c.buyer_id, c.seller_id, c.last_message_at,
            s.shop_name as s_shop, s.username as s_username, s.shop_logo_url as s_logo, s.shop_verified as s_verified,
            b.username as b_username, b.avatar_url as b_avatar,
            (select body from messages m where m.conversation_id = c.id order by m.id desc limit 1) as last_body,
            (select count(*) from messages m where m.conversation_id = c.id and m.sender_id <> $1
               and m.created_at > coalesce(case when c.buyer_id = $1 then c.buyer_read_at else c.seller_read_at end, '-infinity'::timestamptz)) as unread
       from conversations c left join profiles s on s.id = c.seller_id join profiles b on b.id = c.buyer_id
      where (c.buyer_id = $1 or c.seller_id = $1) and exists (select 1 from messages m where m.conversation_id = c.id)
      order by c.last_message_at desc limit 100`,
    [me]
  );
  const conversations = rows.map((r) => {
    const isBuyer = r.buyer_id === me;
    const other = r.kind === "support" ? { id: null, name: TEAM_NAME, image: null, verified: true, team: true } : isBuyer ? { id: r.seller_id, name: r.s_shop || r.s_username, image: r.s_logo || null, verified: !!r.s_verified } : { id: r.buyer_id, name: r.b_username, image: r.b_avatar || null, verified: false };
    return { id: r.id, kind: r.kind, role: isBuyer ? "buyer" : "seller", lastMessageAt: r.last_message_at, lastMessage: r.last_body, unread: Number(r.unread), other };
  });
  return c.json({ ok: true, conversations, unread: conversations.reduce((n, x) => n + x.unread, 0) });
});
messages.post("/support", sending, async (c) => {
  const { body } = validate(await readJson(c), bodySchema);
  if (c.get("user").role === "admin") throw badRequest("Les administrateurs r\xE9pondent depuis l\u2019onglet Messages de l\u2019administration.");
  const conv = await supportConversation(c.get("db"), c.get("user").id);
  const message2 = await addMessage(c, conv, body);
  return c.json({ ok: true, conversationId: conv.id, message: message2 }, 201);
});
messages.post("/", sending, async (c) => {
  const db = c.get("db");
  const me = c.get("user");
  const data = validate(await readJson(c), { sellerId: v.string({ max: 40 }), productId: v.int({ min: 1, optional: true }), ...bodySchema });
  const sellerId = parseUuid(data.sellerId);
  if (sellerId === me.id) throw badRequest("Vous ne pouvez pas vous \xE9crire \xE0 vous-m\xEAme.");
  if (!await publicSeller(db, sellerId)) throw notFound("Boutique introuvable.");
  let product = null;
  if (data.productId) {
    const p = await publicProduct(db, data.productId);
    if (p && p.seller_id === sellerId) product = p;
  }
  await db.query(
    `insert into conversations (kind, buyer_id, seller_id, product_id) values ('shop', $1, $2, $3)
     on conflict (buyer_id, seller_id) where kind = 'shop' do update set product_id = coalesce(excluded.product_id, conversations.product_id)`,
    [me.id, sellerId, product ? product.id : null]
  );
  const [conv] = await db.query("select * from conversations where kind = 'shop' and buyer_id = $1 and seller_id = $2", [me.id, sellerId]);
  const message2 = await addMessage(c, conv, product ? `[Produit : ${product.title}]
${data.body}` : data.body);
  return c.json({ ok: true, conversationId: conv.id, message: message2 }, 201);
});
async function threadPayload(db, conv, viewerId, { asAdmin = false } = {}) {
  const ids = [conv.buyer_id, conv.seller_id].filter(Boolean);
  const people = await db.query("select id, username, role, shop_name, shop_logo_url, avatar_url, shop_verified from profiles where id = any($1::uuid[])", [`{${ids.join(",")}}`]);
  const byId = Object.fromEntries(people.map((p) => [p.id, p]));
  const buyer = byId[conv.buyer_id];
  const seller2 = conv.seller_id ? byId[conv.seller_id] : null;
  const list = await db.query(
    `select m.id, m.sender_id, m.body, m.created_at, p.username as sender_username
       from messages m left join profiles p on p.id = m.sender_id where m.conversation_id = $1 order by m.id desc limit 200`,
    [conv.id]
  );
  const isBuyer = conv.buyer_id === viewerId;
  let other;
  if (conv.kind === "support") other = asAdmin ? { id: buyer.id, name: buyer.username, image: buyer.avatar_url || null, role: buyer.role } : { id: null, name: TEAM_NAME, team: true, verified: true };
  else if (isBuyer) other = { id: seller2.id, name: seller2.shop_name || seller2.username, image: seller2.shop_logo_url || null, verified: !!seller2.shop_verified, isShop: true };
  else other = { id: buyer.id, name: buyer.username, image: buyer.avatar_url || null };
  return {
    conversation: {
      id: conv.id,
      kind: conv.kind,
      role: isBuyer ? "buyer" : "seller",
      other,
      // Vue moderation : les deux participants d'une conversation boutique.
      participants: asAdmin ? { buyer: { id: buyer.id, username: buyer.username }, seller: seller2 ? { id: seller2.id, username: seller2.username, shopName: seller2.shop_name } : null } : void 0
    },
    messages: list.reverse().map((m) => {
      const team = conv.kind === "support" && m.sender_id !== conv.buyer_id;
      return {
        id: m.id,
        body: m.body,
        createdAt: m.created_at,
        team,
        mine: asAdmin ? team : m.sender_id === viewerId,
        author: team ? asAdmin ? `${TEAM_NAME} (${m.sender_username || "admin"})` : TEAM_NAME : m.sender_username || "Compte supprim\xE9"
      };
    })
  };
}
messages.get("/:id", async (c) => {
  const db = c.get("db");
  const me = c.get("user").id;
  const conv = await ownConversation(c);
  const payload = await threadPayload(db, conv, me);
  await db.query(`update conversations set ${conv.buyer_id === me ? "buyer_read_at" : "seller_read_at"} = now() where id = $1`, [conv.id]);
  await db.query("update notifications set read_at = now() where user_id = $1 and link = $2 and read_at is null", [me, `#/messages/${conv.id}`]);
  return c.json({ ok: true, ...payload });
});
messages.post("/:id", sending, async (c) => {
  const conv = await ownConversation(c);
  const { body } = validate(await readJson(c), bodySchema);
  return c.json({ ok: true, message: await addMessage(c, conv, body) }, 201);
});

// src/routes/admin.js
var admin = new Hono2();
admin.use("*", requireAdmin);
var page = (c) => ({
  limit: Math.min(200, Math.max(1, parseInt(c.req.query("limit"), 10) || 50)),
  offset: Math.max(0, parseInt(c.req.query("offset"), 10) || 0)
});
var like3 = (q) => `%${q.replace(/[%_\\]/g, (m) => "\\" + m)}%`;
var qparam = (c) => typeof c.req.query("q") === "string" ? c.req.query("q").trim().slice(0, 100) : "";
async function targetUser(c) {
  const user = await getProfile(c.get("db"), parseUuid(c.req.param("id")));
  if (!user) throw notFound("Utilisateur introuvable.");
  if (user.id === c.get("user").id) throw forbidden("Vous ne pouvez pas effectuer cette action sur votre propre compte.");
  if (user.role === "admin") throw forbidden("Les comptes administrateurs ne sont pas modifiables depuis l\u2019interface.");
  return user;
}
admin.get("/stats", async (c) => {
  const db = c.get("db");
  const [users] = await db.query(`select count(*)::int as total,
      count(*) filter (where role = 'buyer')::int as buyers, count(*) filter (where role = 'seller')::int as sellers,
      count(*) filter (where role = 'admin')::int as admins, count(*) filter (where status = 'suspended')::int as suspended,
      count(*) filter (where status = 'banned')::int as banned, count(*) filter (where seller_status = 'pending')::int as pending_sellers,
      count(*) filter (where created_at >= now() - interval '7 days')::int as new_7d,
      (select count(*)::int from reports where status = 'open') as open_reports
    from profiles`);
  const [products2] = await db.query(`select count(*) filter (where status = 'active')::int as active,
      count(*) filter (where status = 'hidden')::int as hidden, count(*) filter (where status = 'blocked')::int as blocked,
      count(*) filter (where status = 'active' and stock = 0)::int as out_of_stock from products where status <> 'removed'`);
  const [ord] = await db.query(`select count(*)::int as total,
      count(*) filter (where status = 'pending_payment')::int as pending_payment, count(*) filter (where status = 'paid')::int as paid,
      count(*) filter (where status = 'processing')::int as processing, count(*) filter (where status = 'shipped')::int as shipped,
      count(*) filter (where status = 'delivered')::int as delivered, count(*) filter (where status = 'cancelled')::int as cancelled,
      coalesce(sum(total) filter (where payment_status = 'paid' and status <> 'cancelled'), 0)::float8 as revenue,
      coalesce(sum(total) filter (where payment_status = 'paid' and status <> 'cancelled' and paid_at >= now() - interval '30 days'), 0)::float8 as revenue_30d
    from orders`);
  return c.json({
    ok: true,
    users,
    products: products2,
    orders: ord,
    recentOrders: (await adminList(db, { limit: 5 })).orders,
    topSearches: await db.query("select query, count(*)::int as occurrences from search_history group by query order by occurrences desc, max(id) desc limit 8"),
    topViewed: await db.query("select product_title, count(*)::int as views from viewed_products group by product_title order by views desc limit 8")
  });
});
admin.get("/users", async (c) => {
  const db = c.get("db");
  const where = ["true"];
  const params = [];
  const q = qparam(c);
  if (q) {
    params.push(like3(q));
    const n = params.length;
    where.push(`(username ilike $${n} or email ilike $${n} or name ilike $${n} or phone ilike $${n})`);
  }
  const role = c.req.query("role");
  const status = c.req.query("status");
  const ss = c.req.query("sellerStatus");
  if (["buyer", "seller", "admin"].includes(role)) {
    params.push(role);
    where.push(`role = $${params.length}`);
  }
  if (["active", "suspended", "banned"].includes(status)) {
    params.push(status);
    where.push(`status = $${params.length}`);
  }
  if (["none", "pending", "approved", "rejected", "revoked"].includes(ss)) {
    params.push(ss);
    where.push(`seller_status = $${params.length}`);
  }
  const { limit, offset } = page(c);
  const w = where.join(" and ");
  const [{ total }] = await db.query(`select count(*)::int as total from profiles where ${w}`, params);
  const rows = await db.query(
    `select *, (select count(*)::int from orders o where o.user_id = profiles.id) as order_count,
       (select count(*)::int from products p where p.seller_id = profiles.id and p.status <> 'removed') as product_count
     from profiles where ${w} order by created_at desc limit $${params.length + 1} offset $${params.length + 2}`,
    [...params, limit, offset]
  );
  return c.json({ ok: true, total, users: rows.map((r) => ({ ...toPublicUser(r), orderCount: r.order_count, productCount: r.product_count })) });
});
admin.get("/users/:id", async (c) => {
  const db = c.get("db");
  const user = await getProfile(db, parseUuid(c.req.param("id")));
  if (!user) throw notFound("Utilisateur introuvable.");
  const [activity] = await db.query(`select
      (select count(*)::int from orders where user_id = $1) as orders,
      (select coalesce(sum(total), 0)::float8 from orders where user_id = $1 and payment_status = 'paid') as spent,
      (select count(*)::int from favorites where user_id = $1) as favorites,
      (select count(*)::int from products where seller_id = $1 and status <> 'removed') as products,
      (select count(*)::int from auth.sessions where user_id = $1) as active_sessions`, [user.id]);
  return c.json({
    ok: true,
    user: toPublicUser(user),
    activity,
    orders: (await listForUser(db, user.id)).slice(0, 20),
    products: user.seller_status === "approved" ? await productsBySeller(db, user.id) : [],
    logs: await listAdminLogs(db, { targetType: "user", targetId: user.id, limit: 30 })
  });
});
admin.patch("/users/:id/status", async (c) => {
  const db = c.get("db");
  const user = await targetUser(c);
  const data = validate(await readJson(c), {
    status: v.string({ oneOf: ["active", "suspended", "banned"] }),
    reason: v.string({ max: 300, optional: true }),
    days: v.int({ min: 1, max: 3650, optional: true })
  });
  if (data.status !== "active" && !data.reason) throw badRequest("Indiquez le motif.", { reason: "Motif requis." });
  const until = data.status === "suspended" && data.days ? new Date(Date.now() + data.days * 864e5) : null;
  const updated = await updateProfile(db, user.id, { status: data.status, status_reason: data.status === "active" ? null : data.reason, suspended_until: until });
  const auth2 = c.get("auth")();
  const hours = data.status === "banned" ? "876000h" : data.status === "suspended" ? `${(data.days || 3650) * 24}h` : "none";
  await auth2.updateUser(user.id, { ban_duration: hours });
  if (data.status !== "active") await db.query("delete from auth.sessions where user_id = $1", [user.id]);
  if (data.status === "banned") await db.query("update products set status = 'hidden' where seller_id = $1 and status = 'active'", [user.id]);
  await logAdmin(c, `user.${data.status}`, "user", user.id, { username: user.username, reason: data.reason || null, until });
  return c.json({ ok: true, user: toPublicUser(updated) });
});
admin.patch("/users/:id/seller", async (c) => {
  const db = c.get("db");
  const user = await targetUser(c);
  const { action, reason } = validate(await readJson(c), {
    action: v.string({ oneOf: ["approve", "reject", "revoke"] }),
    reason: v.string({ max: 300, optional: true })
  });
  let updated;
  if (action === "approve") {
    if (!["pending", "rejected", "revoked"].includes(user.seller_status)) throw conflict("Aucune demande vendeur \xE0 approuver.");
    updated = await updateProfile(db, user.id, { seller_status: "approved", role: "seller" });
    await notify(db, user.id, { type: "seller", title: "Votre espace vendeur est activ\xE9", body: "Vous pouvez publier vos produits.", link: "#/seller" });
  } else if (action === "reject") {
    if (user.seller_status !== "pending") throw conflict("Aucune demande en attente.");
    updated = await updateProfile(db, user.id, { seller_status: "rejected" });
    await notify(db, user.id, { type: "seller", title: "Demande vendeur refus\xE9e", body: reason || null });
  } else {
    if (user.role !== "seller") throw conflict("Cet utilisateur n\u2019est pas vendeur.");
    updated = await updateProfile(db, user.id, { seller_status: "revoked", role: "buyer", shop_verified: false });
    await db.query("update products set status = 'hidden' where seller_id = $1 and status = 'active'", [user.id]);
    await notify(db, user.id, { type: "seller", title: "Droits vendeur retir\xE9s", body: reason || null });
  }
  await logAdmin(c, `seller.${action}`, "user", user.id, { username: user.username, reason: reason || null });
  return c.json({ ok: true, user: toPublicUser(updated) });
});
admin.patch("/users/:id/verified", async (c) => {
  const user = await targetUser(c);
  const { verified } = validate(await readJson(c), { verified: v.bool() });
  if (verified && user.role !== "seller") throw conflict("Seul un vendeur approuv\xE9 peut \xEAtre certifi\xE9.");
  const updated = await updateProfile(c.get("db"), user.id, { shop_verified: verified });
  if (verified) await notify(c.get("db"), user.id, { type: "seller", title: "Votre boutique est certifi\xE9e", body: "Le badge \xAB Vendeur certifi\xE9 \xBB appara\xEEt sur votre boutique.", link: "#/boutique/" + user.id });
  await logAdmin(c, verified ? "seller.verify" : "seller.unverify", "user", user.id, { username: user.username });
  return c.json({ ok: true, user: toPublicUser(updated) });
});
admin.post("/users/:id/reset-link", async (c) => {
  const user = await targetUser(c);
  if (!user.email) throw conflict("Ce compte n\u2019a pas d\u2019adresse e-mail.");
  const link = await c.get("auth")().generateRecoveryLink(user.email, `${siteUrl(c)}/`);
  await logAdmin(c, "user.reset_link", "user", user.id, { username: user.username });
  return c.json({ ok: true, resetUrl: link, expiresInHours: 1 });
});
admin.delete("/users/:id", async (c) => {
  const user = await targetUser(c);
  const { confirm } = validate(await readJson(c), { confirm: v.string({ max: 60 }) });
  if (confirm.toLowerCase() !== user.username.toLowerCase()) throw badRequest("Confirmation incorrecte : saisissez exactement le nom d\u2019utilisateur.", { confirm: "Ne correspond pas." });
  await logAdmin(c, "user.delete", "user", user.id, { username: user.username });
  await deleteAccount(c, user.id);
  return c.json({ ok: true, message: "Compte supprim\xE9 (donn\xE9es personnelles effac\xE9es, commandes conserv\xE9es anonymis\xE9es)." });
});
admin.get("/products", async (c) => {
  const db = c.get("db");
  const where = ["true"];
  const params = [];
  const q = qparam(c);
  if (q) {
    params.push(like3(q));
    where.push(`(p.title ilike $${params.length} or p.brand ilike $${params.length})`);
  }
  const st = c.req.query("status");
  if (["active", "hidden", "blocked", "removed"].includes(st)) {
    params.push(st);
    where.push(`p.status = $${params.length}`);
  }
  const { limit, offset } = page(c);
  const w = where.join(" and ");
  const [{ total }] = await db.query(`select count(*)::int as total from products p where ${w}`, params);
  const rows = await db.query(
    `select p.*, u.shop_name as seller_shop, u.username as seller_username from products p left join profiles u on u.id = p.seller_id
     where ${w} order by p.id desc limit $${params.length + 1} offset $${params.length + 2}`,
    [...params, limit, offset]
  );
  return c.json({ ok: true, total, products: await withImages(db, rows) });
});
admin.post("/products", async (c) => {
  const db = c.get("db");
  const data = validate(await readJson(c), productSchema(false, { allowStatus: false }));
  await checkProductData(db, data);
  const [dup] = await db.query("select 1 from products where lower(title) = lower($1)", [data.title]);
  if (dup) throw conflict("Un produit porte d\xE9j\xE0 ce titre.");
  const product = await createProduct(db, data, null);
  await logAdmin(c, "product.create", "product", product.id, { title: product.title });
  return c.json({ ok: true, product }, 201);
});
admin.patch("/products/:id", async (c) => {
  const db = c.get("db");
  const product = await productById(db, parseId(c.req.param("id")));
  if (!product) throw notFound("Produit introuvable.");
  const data = validate(await readJson(c), productSchema(true, { allowStatus: false }));
  await checkProductData(db, data, product);
  const updated = await updateProduct(db, product.id, data);
  await notifyFavoriteWatchers(db, product, updated);
  await logAdmin(c, "product.update", "product", product.id, { title: product.title, fields: Object.keys(data) });
  return c.json({ ok: true, product: updated });
});
admin.patch("/products/:id/status", async (c) => {
  const db = c.get("db");
  const product = await productById(db, parseId(c.req.param("id")));
  if (!product) throw notFound("Produit introuvable.");
  const { status, reason } = validate(await readJson(c), {
    status: v.string({ oneOf: ["active", "hidden", "blocked"] }),
    reason: v.string({ max: 300, optional: true })
  });
  await db.query("update products set status = $1, updated_at = now() where id = $2", [status, product.id]);
  if (product.seller_id && status === "blocked") {
    await notify(db, product.seller_id, { type: "product", title: `Produit bloqu\xE9 : ${product.title}`, body: reason || null, link: "#/seller" });
  }
  await logAdmin(c, `product.${status}`, "product", product.id, { title: product.title, reason: reason || null });
  return c.json({ ok: true, product: await productById(db, product.id) });
});
admin.delete("/products/:id", async (c) => {
  const db = c.get("db");
  const product = await productById(db, parseId(c.req.param("id")));
  if (!product) throw notFound("Produit introuvable.");
  if ((await readJson(c)).confirm !== true) throw badRequest('Confirmation requise ({ "confirm": true }).');
  const [used] = await db.query("select 1 from order_items where product_id = $1 limit 1", [product.id]);
  let mode;
  if (used) {
    await db.query("update products set status = 'removed', updated_at = now() where id = $1", [product.id]);
    await db.query("delete from cart_items where product_id = $1", [product.id]);
    mode = "removed";
  } else {
    const paths = (await db.query("select storage_path from product_images where product_id = $1 and storage_path is not null", [product.id])).map((r) => r.storage_path);
    await db.query("delete from products where id = $1", [product.id]);
    for (const p of paths) await c.get("auth")().remove(p);
    mode = "deleted";
  }
  await logAdmin(c, `product.${mode}`, "product", product.id, { title: product.title });
  return c.json({ ok: true, mode, message: mode === "deleted" ? "Produit supprim\xE9 d\xE9finitivement." : "Produit retir\xE9 du catalogue (conserv\xE9 car pr\xE9sent dans des commandes)." });
});
admin.get("/categories", async (c) => c.json({ ok: true, categories: await listCategories(c.get("db"), { includeInactive: true }) }));
admin.post("/categories", async (c) => {
  const db = c.get("db");
  const data = validate(await readJson(c), {
    slug: v.string({ min: 2, max: 40, pattern: /^[a-z0-9-]+$/, label: "Minuscules, chiffres et tirets uniquement." }),
    name: v.string({ min: 2, max: 60 }),
    position: v.int({ min: 0, max: 999, optional: true })
  });
  const [exists] = await db.query("select 1 from categories where slug = $1", [data.slug]);
  if (exists) throw conflict("Cette cat\xE9gorie existe d\xE9j\xE0.");
  const [r] = await db.query("insert into categories (slug, name, position) values ($1, $2, $3) returning id", [data.slug, data.name, data.position ?? 50]);
  await logAdmin(c, "category.create", "category", r.id, data);
  return c.json({ ok: true, categories: await listCategories(db, { includeInactive: true }) }, 201);
});
admin.patch("/categories/:id", async (c) => {
  const db = c.get("db");
  const id = parseId(c.req.param("id"));
  const [cat] = await db.query("select * from categories where id = $1", [id]);
  if (!cat) throw notFound("Cat\xE9gorie introuvable.");
  const data = validate(await readJson(c), {
    name: v.string({ min: 2, max: 60, optional: true }),
    position: v.int({ min: 0, max: 999, optional: true }),
    active: v.bool({ optional: true })
  });
  await db.query(
    "update categories set name = $1, position = $2, active = $3 where id = $4",
    [data.name ?? cat.name, data.position ?? cat.position, data.active ?? cat.active, id]
  );
  await logAdmin(c, "category.update", "category", id, data);
  return c.json({ ok: true, categories: await listCategories(db, { includeInactive: true }) });
});
admin.get("/orders", async (c) => {
  const st = c.req.query("status");
  return c.json({ ok: true, ...await adminList(c.get("db"), { status: STATUS_LABELS[st] ? st : void 0, q: qparam(c), ...page(c) }) });
});
admin.get("/orders/:id", async (c) => {
  const db = c.get("db");
  const order = await getOrder(db, parseId(c.req.param("id")));
  if (!order) throw notFound("Commande introuvable.");
  order.payments = await db.query("select id, provider, provider_ref, amount, status, created_at, updated_at from payments where order_id = $1", [order.id]);
  order.customer = order.user_id ? toPublicUser(await getProfile(db, order.user_id)) : null;
  return c.json({ ok: true, order });
});
admin.patch("/orders/:id/status", async (c) => {
  const id = parseId(c.req.param("id"));
  const { status, note } = validate(await readJson(c), {
    status: v.string({ oneOf: ["processing", "shipped", "delivered", "cancelled"] }),
    note: v.string({ max: 300, optional: true })
  });
  const order = await changeStatus(c.get("db"), id, status, { by: c.get("user").id, source: "admin", note: note || null });
  await logAdmin(c, `order.${status}`, "order", id, { reference: order.reference, note: note || null });
  return c.json({ ok: true, order });
});
admin.post("/orders/:id/confirm-payment", async (c) => {
  const db = c.get("db");
  const id = parseId(c.req.param("id"));
  const { reference: reference2, note } = validate(await readJson(c), {
    reference: v.string({ max: 100, optional: true }),
    note: v.string({ max: 300, optional: true })
  });
  const order = await getOrder(db, id);
  if (!order) throw notFound("Commande introuvable.");
  const { order: updated, alreadyPaid } = await markPaid(db, id, {
    provider: "wave_manual",
    providerRef: reference2 ? `manual:${reference2}` : null,
    amount: order.total,
    by: c.get("user").id,
    source: "admin",
    note: note || "Paiement Wave v\xE9rifi\xE9 manuellement par un administrateur"
  });
  await logAdmin(c, "order.confirm_payment", "order", id, { reference: order.reference, waveReference: reference2 || null });
  return c.json({ ok: true, order: updated, alreadyPaid });
});
admin.get("/payments", async (c) => {
  const { limit, offset } = page(c);
  return c.json({
    ok: true,
    payments: await c.get("db").query(
      `select p.id, p.order_id, o.reference, p.provider, p.provider_ref, p.amount, p.status, p.last_event, p.created_at, p.updated_at,
              u.username as confirmed_by_username
       from payments p join orders o on o.id = p.order_id left join profiles u on u.id = p.confirmed_by
       order by p.id desc limit $1 offset $2`,
      [limit, offset]
    )
  });
});
admin.get("/conversations", async (c) => {
  const kind = c.req.query("kind") === "shop" ? "shop" : "support";
  const q = qparam(c);
  const params = [kind];
  let extra = "";
  if (q) {
    params.push(like3(q));
    extra = ` and (b.username ilike $2 or s.username ilike $2 or s.shop_name ilike $2)`;
  }
  const rows = await c.get("db").query(
    `select c.id, c.kind, c.last_message_at, c.seller_read_at, b.id as buyer_id, b.username as buyer_username, b.role as buyer_role,
            s.id as seller_id, s.username as seller_username, s.shop_name,
            (select body from messages m where m.conversation_id = c.id order by m.id desc limit 1) as last_body,
            (select count(*) from messages m where m.conversation_id = c.id) as total,
            (select count(*) from messages m where m.conversation_id = c.id and m.sender_id = c.buyer_id
               and m.created_at > coalesce(c.seller_read_at, '-infinity'::timestamptz)) as unread
       from conversations c join profiles b on b.id = c.buyer_id left join profiles s on s.id = c.seller_id
      where c.kind = $1 ${extra} and exists (select 1 from messages m where m.conversation_id = c.id)
      order by c.last_message_at desc limit 200`,
    params
  );
  return c.json({
    ok: true,
    conversations: rows.map((r) => ({
      id: r.id,
      kind: r.kind,
      lastMessageAt: r.last_message_at,
      lastMessage: r.last_body,
      total: Number(r.total),
      unread: r.kind === "support" ? Number(r.unread) : 0,
      buyer: { id: r.buyer_id, username: r.buyer_username, role: r.buyer_role },
      seller: r.seller_id ? { id: r.seller_id, username: r.seller_username, shopName: r.shop_name } : null
    }))
  });
});
async function anyConversation(c) {
  const [conv] = await c.get("db").query("select * from conversations where id = $1", [parseId(c.req.param("id"))]);
  if (!conv) throw notFound("Conversation introuvable.");
  return conv;
}
admin.get("/conversations/:id", async (c) => {
  const db = c.get("db");
  const conv = await anyConversation(c);
  const payload = await threadPayload(db, conv, c.get("user").id, { asAdmin: true });
  if (conv.kind === "support") await db.query("update conversations set seller_read_at = now() where id = $1", [conv.id]);
  await db.query("update notifications set read_at = now() where user_id = $1 and link = $2 and read_at is null", [c.get("user").id, `#/admin?tab=messages&c=${conv.id}`]);
  return c.json({ ok: true, ...payload });
});
admin.post("/conversations/:id", sending, async (c) => {
  const conv = await anyConversation(c);
  if (conv.kind !== "support") throw forbidden("Les conversations entre acheteurs et vendeurs sont en lecture seule. \xC9crivez directement \xE0 l\u2019utilisateur.");
  const { body } = validate(await readJson(c), bodySchema);
  const message2 = await addMessage(c, conv, body, { asTeam: true });
  await logAdmin(c, "message.reply", "user", conv.buyer_id, null);
  return c.json({ ok: true, message: message2 }, 201);
});
admin.post("/users/:id/message", sending, async (c) => {
  const user = await targetUser(c);
  const { body } = validate(await readJson(c), bodySchema);
  const conv = await supportConversation(c.get("db"), user.id);
  const message2 = await addMessage(c, conv, body, { asTeam: true });
  await logAdmin(c, "message.send", "user", user.id, { username: user.username });
  return c.json({ ok: true, conversationId: conv.id, message: message2 }, 201);
});
admin.get("/reports", async (c) => {
  const st = c.req.query("status");
  const ok = ["open", "resolved"].includes(st);
  return c.json({
    ok: true,
    reports: await c.get("db").query(
      `select r.*, u.username from reports r left join profiles u on u.id = r.user_id ${ok ? "where r.status = $1" : ""} order by r.id desc limit 200`,
      ok ? [st] : []
    )
  });
});
admin.patch("/reports/:id", async (c) => {
  const db = c.get("db");
  const id = parseId(c.req.param("id"));
  const { status, note } = validate(await readJson(c), {
    status: v.string({ oneOf: ["open", "resolved"] }),
    note: v.string({ max: 500, optional: true })
  });
  const [r] = await db.query("select * from reports where id = $1", [id]);
  if (!r) throw notFound("Signalement introuvable.");
  await db.query(`update reports set status = $1, admin_note = coalesce($2, admin_note),
      resolved_at = case when $1 = 'resolved' then now() else null end where id = $3`, [status, note || null, id]);
  if (status === "resolved" && r.user_id) await notify(db, r.user_id, { type: "support", title: "Votre signalement a \xE9t\xE9 trait\xE9", body: note || null });
  await logAdmin(c, `report.${status}`, "report", id, { note: note || null });
  return c.json({ ok: true });
});
admin.get("/logs", async (c) => c.json({ ok: true, logs: await listAdminLogs(c.get("db"), page(c)) }));

// src/search/fuzzyMatch.js
function normalize2(s) {
  return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}
function levenshtein(a, b2) {
  const m = a.length, n = b2.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b2[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}
function findClosestWord(word, vocabulary) {
  const norm = normalize2(word);
  if (vocabulary.includes(norm)) return norm;
  let best = null, bestDist = Infinity;
  for (const candidate of vocabulary) {
    if (Math.abs(candidate.length - norm.length) > 3) continue;
    const d = levenshtein(norm, candidate);
    const threshold = norm.length <= 4 ? 1 : 2;
    if (d <= threshold && d < bestDist) {
      bestDist = d;
      best = candidate;
    }
  }
  return best;
}

// src/search/synonyms.js
var CONCEPTS = {
  iphone: ["iphone", "telephone", "tel", "smartphone", "portable", "phone"],
  macbook: ["macbook", "ordinateur", "ordi", "pc", "laptop"],
  ipad: ["ipad", "tablette", "tablet"],
  airpods: ["airpods", "ecouteurs", "casque", "earphones", "oreillette"],
  montre: ["montre", "watch", "rolex"],
  bracelet: ["bracelet", "bijou", "bijoux"],
  sneakers: ["sneakers", "basket", "baskets", "chaussure", "chaussures"],
  samsung: ["samsung", "galaxy"],
  apple: ["apple", "iphone", "macbook", "ipad", "airpods"],
  livraison: ["livraison", "delai", "expedition", "shipping", "transport"],
  paiement: ["paiement", "payer", "wave", "money", "argent", "orange money", "mtn"],
  prix: ["prix", "cout", "tarif", "budget", "cher", "combien"],
  commande: ["commande", "suivi", "statut", "tracking", "colis"],
  compte: ["compte", "inscription", "connexion", "login", "inscrire"],
  favoris: ["favori", "favoris", "coeur", "wishlist"],
  bonjour: ["bonjour", "salut", "hello", "coucou", "slt", "bjr", "bsr"],
  merci: ["merci", "thanks", "remerciement"],
  parametres: ["parametre", "parametres", "reglage", "reglages", "settings"],
  theme_sombre: ["sombre", "dark", "noir"],
  theme_clair: ["clair", "light", "blanc"]
};
var FULL_VOCABULARY = Array.from(
  new Set(Object.values(CONCEPTS).flat())
);
var WORD_TO_CONCEPTS = {};
Object.entries(CONCEPTS).forEach(([concept, words]) => {
  words.forEach((w) => {
    if (!WORD_TO_CONCEPTS[w]) WORD_TO_CONCEPTS[w] = [];
    WORD_TO_CONCEPTS[w].push(concept);
  });
});

// src/search/searchEngine.js
function buildVocabulary(products2) {
  const words = /* @__PURE__ */ new Set();
  products2.forEach((p) => {
    normalize2(p.title).split(/[^a-z0-9]+/).filter(Boolean).forEach((w) => words.add(w));
    normalize2(p.category).split(/[^a-z0-9]+/).filter(Boolean).forEach((w) => words.add(w));
    if (p.brand) normalize2(p.brand).split(/[^a-z0-9]+/).filter(Boolean).forEach((w) => words.add(w));
  });
  return Array.from(words);
}
var UMBRELLA_CONCEPTS = /* @__PURE__ */ new Set(["apple"]);
function expandWithSynonyms(word) {
  const results = /* @__PURE__ */ new Set([word]);
  const concepts = WORD_TO_CONCEPTS[word];
  if (concepts) {
    concepts.forEach((concept) => {
      if (UMBRELLA_CONCEPTS.has(concept)) return;
      (CONCEPTS[concept] || []).forEach((syn) => results.add(syn));
    });
  }
  return Array.from(results);
}
function search(products2, filters = {}) {
  const { query = "", category = "all", minPrice, maxPrice, inStockOnly = false, brand, vendor } = filters;
  const vocabulary = buildVocabulary(products2);
  const normQuery = normalize2(query);
  let effectiveQuery = query;
  let correctedFrom = null;
  const queryTerms = normQuery ? normQuery.split(/[^a-z0-9]+/).filter(Boolean) : [];
  const expandedTerms = queryTerms.length ? Array.from(new Set(queryTerms.flatMap(expandWithSynonyms))) : [];
  function scoreProduct(p) {
    if (!normQuery) return 1;
    const title = normalize2(p.title);
    const cat = normalize2(p.category);
    const brandNorm = normalize2(p.brand || "");
    if (title === normQuery) return 100;
    if (title.startsWith(normQuery)) return 60;
    let score = 0;
    for (const term of expandedTerms) {
      if (title.includes(term)) score = Math.max(score, 40);
      else if (cat.includes(term) || brandNorm.includes(term)) score = Math.max(score, 20);
    }
    return score;
  }
  let scored = products2.map((p) => ({ product: p, score: scoreProduct(p) }));
  let matched = scored.filter((s) => s.score > 0);
  if (normQuery && matched.length === 0) {
    for (const term of queryTerms) {
      const corrected = findClosestWord(term, vocabulary);
      if (corrected) {
        correctedFrom = query;
        effectiveQuery = corrected;
        const correctedExpanded = expandWithSynonyms(corrected);
        scored = products2.map((p) => {
          const title = normalize2(p.title);
          const hit = correctedExpanded.some((t) => title.includes(t));
          return { product: p, score: hit ? 40 : 0 };
        });
        matched = scored.filter((s) => s.score > 0);
        if (matched.length) break;
      }
    }
  }
  const filtered = matched.filter(({ product: p }) => {
    if (category !== "all" && p.category !== category) return false;
    if (brand && normalize2(p.brand || "") !== normalize2(brand)) return false;
    if (vendor && normalize2(p.vendor || "") !== normalize2(vendor)) return false;
    if (typeof minPrice === "number" && p.price < minPrice) return false;
    if (typeof maxPrice === "number" && p.price > maxPrice) return false;
    if (inStockOnly && !p.in_stock) return false;
    return true;
  });
  filtered.sort((a, b2) => b2.score - a.score || a.product.price - b2.product.price);
  return {
    results: filtered.map((f) => f.product),
    correctedFrom,
    effectiveQuery
  };
}

// src/routes/catalog.js
var products = new Hono2();
products.get("/", async (c) => {
  const db = c.get("db");
  const cat = c.req.query("category");
  const params = [];
  let extra = "";
  if (cat && cat !== "all") {
    params.push(cat);
    extra += ` and p.category = $${params.length}`;
  }
  if (c.req.query("promo") === "true") extra += " and (p.is_promo or p.old_price is not null)";
  return c.json({ products: await publicProducts(db, extra, params) });
});
products.get("/categories", async (c) => c.json({ categories: await listCategories(c.get("db")) }));
products.get("/item/:id", async (c) => {
  const db = c.get("db");
  const product = await publicProduct(db, parseId(c.req.param("id")));
  if (!product) throw notFound("Produit introuvable.");
  const related = (await publicProducts(db, " and p.category = $1 and p.id <> $2", [product.category, product.id])).slice(0, 4);
  return c.json({ product, related });
});
async function personalizationAllowed(c) {
  const u = c.get("user");
  if (!u) return true;
  return !!(await getPreferences(c.get("db"), u.id)).personalization;
}
var searchRoute = new Hono2();
searchRoute.get("/", async (c) => {
  const db = c.get("db");
  const q = c.req.query("q") || "";
  if (q.length > 200) throw badRequest("Recherche invalide.");
  const all = await publicProducts(db);
  const { results, correctedFrom, effectiveQuery } = search(all, { query: q, category: c.req.query("category") || "all" });
  if (q.trim().length >= 2 && await personalizationAllowed(c)) {
    const sid = (c.req.query("sessionId") || "").slice(0, 80) || null;
    await db.query(
      "insert into search_history (user_id, session_id, query, corrected_to, results_count) values ($1, $2, $3, $4, $5)",
      [c.get("user")?.id || null, sid, q.slice(0, 200), correctedFrom || null, results.length]
    );
  }
  return c.json({ results, correctedFrom, effectiveQuery, count: results.length });
});
var memory = new Hono2();
memory.post("/viewed", async (c) => {
  const body = await readJson(c);
  const title = typeof body.productTitle === "string" ? body.productTitle.slice(0, 200) : "";
  if (!title) throw badRequest("productTitle requis.");
  if (!await personalizationAllowed(c)) return c.json({ ok: true, skipped: true });
  const sid = typeof body.sessionId === "string" ? body.sessionId.slice(0, 80) : null;
  await c.get("db").query("insert into viewed_products (user_id, session_id, product_title) values ($1, $2, $3)", [c.get("user")?.id || null, sid, title]);
  return c.json({ ok: true });
});
function info(c, version) {
  const env = c.env;
  return c.json({
    ok: true,
    version,
    supportWhatsapp: env.WHATSAPP_NUMBER || "2250173176867",
    supportEmail: env.SUPPORT_EMAIL || null,
    features: {
      emailReset: true,
      waveApi: !!env.WAVE_API_KEY,
      twoFactor: false,
      pushNotifications: false,
      emailNotifications: false,
      savedPaymentMethods: false
    },
    languages: ["fr"],
    currencies: ["XOF"],
    country: "CI"
  });
}

// src/app.js
var VERSION = "3.0.0";
function createApp({ getDb, getAuth }) {
  const app2 = new Hono2();
  app2.onError((err, c) => errorResponse(err, c));
  app2.use("/api/*", async (c, next) => {
    c.set("db", getDb(c.env, c));
    let client = null;
    c.set("auth", () => client = client || getAuth(c.env));
    try {
      await next();
    } finally {
      const db = c.get("db");
      if (db && db.end) {
        let ctx = null;
        try {
          ctx = c.executionCtx;
        } catch {
          ctx = null;
        }
        if (ctx) ctx.waitUntil(db.end());
        else await db.end();
      }
    }
  });
  app2.use("/api/*", securityHeaders);
  app2.use("/api/*", async (c, next) => c.req.path === "/api/payments/wave/webhook" ? next() : originCheck(c, next));
  app2.use("/api/*", async (c, next) => c.req.path === "/api/payments/wave/webhook" || c.req.path === "/api/health" ? next() : loadSession(c, next));
  app2.get("/api/health", async (c) => {
    let database = "ok";
    try {
      await c.get("db").query("select 1");
    } catch (e) {
      database = "indisponible";
      console.error("[health] base :", e.message);
    }
    return c.json({ status: database === "ok" ? "ok" : "degraded", database, service: "azriel-paradise-api", version: VERSION, time: (/* @__PURE__ */ new Date()).toISOString() }, database === "ok" ? 200 : 503);
  });
  app2.get("/api/info", (c) => info(c, VERSION));
  app2.route("/api/auth", auth);
  app2.route("/api/account", account);
  app2.route("/api/favorites", favorites);
  app2.route("/api/cart", cart);
  app2.route("/api/orders", ordersRoute);
  app2.route("/api/payments", payments);
  app2.route("/api/seller", seller);
  app2.route("/api/admin", admin);
  app2.route("/api/products", products);
  app2.route("/api/search", searchRoute);
  app2.route("/api/memory", memory);
  app2.route("/api/sellers", sellers);
  app2.route("/api/messages", messages);
  app2.all("/api/*", (c) => c.json({ ok: false, error: "Route API inconnue.", code: "NOT_FOUND" }, 404));
  return app2;
}

// node_modules/postgres/src/index.js
import os from "os";
import fs from "fs";

// node_modules/postgres/src/query.js
var originCache = /* @__PURE__ */ new Map();
var originStackCache = /* @__PURE__ */ new Map();
var originError = Symbol("OriginError");
var CLOSE = {};
var Query = class extends Promise {
  constructor(strings, args, handler, canceller, options = {}) {
    let resolve, reject;
    super((a, b2) => {
      resolve = a;
      reject = b2;
    });
    this.tagged = Array.isArray(strings.raw);
    this.strings = strings;
    this.args = args;
    this.handler = handler;
    this.canceller = canceller;
    this.options = options;
    this.state = null;
    this.statement = null;
    this.resolve = (x) => (this.active = false, resolve(x));
    this.reject = (x) => (this.active = false, reject(x));
    this.active = false;
    this.cancelled = null;
    this.executed = false;
    this.signature = "";
    this[originError] = this.handler.debug ? new Error() : this.tagged && cachedError(this.strings);
  }
  get origin() {
    return (this.handler.debug ? this[originError].stack : this.tagged && originStackCache.has(this.strings) ? originStackCache.get(this.strings) : originStackCache.set(this.strings, this[originError].stack).get(this.strings)) || "";
  }
  static get [Symbol.species]() {
    return Promise;
  }
  cancel() {
    return this.canceller && (this.canceller(this), this.canceller = null);
  }
  simple() {
    this.options.simple = true;
    this.options.prepare = false;
    return this;
  }
  async readable() {
    this.simple();
    this.streaming = true;
    return this;
  }
  async writable() {
    this.simple();
    this.streaming = true;
    return this;
  }
  cursor(rows = 1, fn) {
    this.options.simple = false;
    if (typeof rows === "function") {
      fn = rows;
      rows = 1;
    }
    this.cursorRows = rows;
    if (typeof fn === "function")
      return this.cursorFn = fn, this;
    let prev;
    return {
      [Symbol.asyncIterator]: () => ({
        next: () => {
          if (this.executed && !this.active)
            return { done: true };
          prev && prev();
          const promise = new Promise((resolve, reject) => {
            this.cursorFn = (value) => {
              resolve({ value, done: false });
              return new Promise((r) => prev = r);
            };
            this.resolve = () => (this.active = false, resolve({ done: true }));
            this.reject = (x) => (this.active = false, reject(x));
          });
          this.execute();
          return promise;
        },
        return() {
          prev && prev(CLOSE);
          return { done: true };
        }
      })
    };
  }
  describe() {
    this.options.simple = false;
    this.onlyDescribe = this.options.prepare = true;
    return this;
  }
  stream() {
    throw new Error(".stream has been renamed to .forEach");
  }
  forEach(fn) {
    this.forEachFn = fn;
    this.handle();
    return this;
  }
  raw() {
    this.isRaw = true;
    return this;
  }
  values() {
    this.isRaw = "values";
    return this;
  }
  async handle() {
    !this.executed && (this.executed = true) && await 1 && this.handler(this);
  }
  execute() {
    this.handle();
    return this;
  }
  then() {
    this.handle();
    return super.then.apply(this, arguments);
  }
  catch() {
    this.handle();
    return super.catch.apply(this, arguments);
  }
  finally() {
    this.handle();
    return super.finally.apply(this, arguments);
  }
};
function cachedError(xs) {
  if (originCache.has(xs))
    return originCache.get(xs);
  const x = Error.stackTraceLimit;
  Error.stackTraceLimit = 4;
  originCache.set(xs, new Error());
  Error.stackTraceLimit = x;
  return originCache.get(xs);
}

// node_modules/postgres/src/errors.js
var PostgresError = class extends Error {
  constructor(x) {
    super(x.message);
    this.name = this.constructor.name;
    Object.assign(this, x);
  }
};
var Errors = {
  connection,
  postgres,
  generic,
  notSupported
};
function connection(x, options, socket) {
  const { host, port } = socket || options;
  const error = Object.assign(
    new Error("write " + x + " " + (options.path || host + ":" + port)),
    {
      code: x,
      errno: x,
      address: options.path || host
    },
    options.path ? {} : { port }
  );
  Error.captureStackTrace(error, connection);
  return error;
}
function postgres(x) {
  const error = new PostgresError(x);
  Error.captureStackTrace(error, postgres);
  return error;
}
function generic(code, message2) {
  const error = Object.assign(new Error(code + ": " + message2), { code });
  Error.captureStackTrace(error, generic);
  return error;
}
function notSupported(x) {
  const error = Object.assign(
    new Error(x + " (B) is not supported"),
    {
      code: "MESSAGE_NOT_SUPPORTED",
      name: x
    }
  );
  Error.captureStackTrace(error, notSupported);
  return error;
}

// node_modules/postgres/src/types.js
var types4 = {
  string: {
    to: 25,
    from: null,
    // defaults to string
    serialize: (x) => "" + x
  },
  number: {
    to: 0,
    from: [21, 23, 26, 700, 701],
    serialize: (x) => "" + x,
    parse: (x) => +x
  },
  json: {
    to: 114,
    from: [114, 3802],
    serialize: (x) => JSON.stringify(x),
    parse: (x) => JSON.parse(x)
  },
  boolean: {
    to: 16,
    from: 16,
    serialize: (x) => x === true ? "t" : "f",
    parse: (x) => x === "t"
  },
  date: {
    to: 1184,
    from: [1082, 1114, 1184],
    serialize: (x) => (x instanceof Date ? x : new Date(x)).toISOString(),
    parse: (x) => new Date(x)
  },
  bytea: {
    to: 17,
    from: 17,
    serialize: (x) => "\\x" + Buffer.from(x).toString("hex"),
    parse: (x) => Buffer.from(x.slice(2), "hex")
  }
};
var NotTagged = class {
  then() {
    notTagged();
  }
  catch() {
    notTagged();
  }
  finally() {
    notTagged();
  }
};
var Identifier = class extends NotTagged {
  constructor(value) {
    super();
    this.value = escapeIdentifier(value);
  }
};
var Parameter = class extends NotTagged {
  constructor(value, type, array) {
    super();
    this.value = value;
    this.type = type;
    this.array = array;
  }
};
var Builder = class extends NotTagged {
  constructor(first, rest) {
    super();
    this.first = first;
    this.rest = rest;
  }
  build(before, parameters, types5, options) {
    const keyword = builders.map(([x, fn]) => ({ fn, i: before.search(x) })).sort((a, b2) => a.i - b2.i).pop();
    return keyword.i === -1 ? escapeIdentifiers(this.first, options) : keyword.fn(this.first, this.rest, parameters, types5, options);
  }
};
function handleValue(x, parameters, types5, options) {
  let value = x instanceof Parameter ? x.value : x;
  if (value === void 0) {
    x instanceof Parameter ? x.value = options.transform.undefined : value = x = options.transform.undefined;
    if (value === void 0)
      throw Errors.generic("UNDEFINED_VALUE", "Undefined values are not allowed");
  }
  return "$" + types5.push(
    x instanceof Parameter ? (parameters.push(x.value), x.array ? x.array[x.type || inferType(x.value)] || x.type || firstIsString(x.value) : x.type) : (parameters.push(x), inferType(x))
  );
}
var defaultHandlers = typeHandlers(types4);
function stringify(q, string, value, parameters, types5, options) {
  for (let i = 1; i < q.strings.length; i++) {
    string += stringifyValue(string, value, parameters, types5, options) + q.strings[i];
    value = q.args[i];
  }
  return string;
}
function stringifyValue(string, value, parameters, types5, o) {
  return value instanceof Builder ? value.build(string, parameters, types5, o) : value instanceof Query ? fragment(value, parameters, types5, o) : value instanceof Identifier ? value.value : value && value[0] instanceof Query ? value.reduce((acc, x) => acc + " " + fragment(x, parameters, types5, o), "") : handleValue(value, parameters, types5, o);
}
function fragment(q, parameters, types5, options) {
  q.fragment = true;
  return stringify(q, q.strings[0], q.args[0], parameters, types5, options);
}
function valuesBuilder(first, parameters, types5, columns, options) {
  return first.map(
    (row) => "(" + columns.map(
      (column) => stringifyValue("values", row[column], parameters, types5, options)
    ).join(",") + ")"
  ).join(",");
}
function values(first, rest, parameters, types5, options) {
  const multi = Array.isArray(first[0]);
  const columns = rest.length ? rest.flat() : Object.keys(multi ? first[0] : first);
  return valuesBuilder(multi ? first : [first], parameters, types5, columns, options);
}
function select(first, rest, parameters, types5, options) {
  typeof first === "string" && (first = [first].concat(rest));
  if (Array.isArray(first))
    return escapeIdentifiers(first, options);
  let value;
  const columns = rest.length ? rest.flat() : Object.keys(first);
  return columns.map((x) => {
    value = first[x];
    return (value instanceof Query ? fragment(value, parameters, types5, options) : value instanceof Identifier ? value.value : handleValue(value, parameters, types5, options)) + " as " + escapeIdentifier(options.transform.column.to ? options.transform.column.to(x) : x);
  }).join(",");
}
var builders = Object.entries({
  values,
  in: (...xs) => {
    const x = values(...xs);
    return x === "()" ? "(null)" : x;
  },
  select,
  as: select,
  returning: select,
  "\\(": select,
  update(first, rest, parameters, types5, options) {
    return (rest.length ? rest.flat() : Object.keys(first)).map(
      (x) => escapeIdentifier(options.transform.column.to ? options.transform.column.to(x) : x) + "=" + stringifyValue("values", first[x], parameters, types5, options)
    );
  },
  insert(first, rest, parameters, types5, options) {
    const columns = rest.length ? rest.flat() : Object.keys(Array.isArray(first) ? first[0] : first);
    return "(" + escapeIdentifiers(columns, options) + ")values" + valuesBuilder(Array.isArray(first) ? first : [first], parameters, types5, columns, options);
  }
}).map(([x, fn]) => [new RegExp("((?:^|[\\s(])" + x + "(?:$|[\\s(]))(?![\\s\\S]*\\1)", "i"), fn]);
function notTagged() {
  throw Errors.generic("NOT_TAGGED_CALL", "Query not called as a tagged template literal");
}
var serializers = defaultHandlers.serializers;
var parsers = defaultHandlers.parsers;
function firstIsString(x) {
  if (Array.isArray(x))
    return firstIsString(x[0]);
  return typeof x === "string" ? 1009 : 0;
}
var mergeUserTypes = function(types5) {
  const user = typeHandlers(types5 || {});
  return {
    serializers: Object.assign({}, serializers, user.serializers),
    parsers: Object.assign({}, parsers, user.parsers)
  };
};
function typeHandlers(types5) {
  return Object.keys(types5).reduce((acc, k) => {
    types5[k].from && [].concat(types5[k].from).forEach((x) => acc.parsers[x] = types5[k].parse);
    if (types5[k].serialize) {
      acc.serializers[types5[k].to] = types5[k].serialize;
      types5[k].from && [].concat(types5[k].from).forEach((x) => acc.serializers[x] = types5[k].serialize);
    }
    return acc;
  }, { parsers: {}, serializers: {} });
}
function escapeIdentifiers(xs, { transform: { column } }) {
  return xs.map((x) => escapeIdentifier(column.to ? column.to(x) : x)).join(",");
}
var escapeIdentifier = function escape(str) {
  return '"' + str.replace(/"/g, '""').replace(/\./g, '"."') + '"';
};
var inferType = function inferType2(x) {
  return x instanceof Parameter ? x.type : x instanceof Date ? 1184 : x instanceof Uint8Array ? 17 : x === true || x === false ? 16 : typeof x === "bigint" ? 20 : Array.isArray(x) ? inferType2(x[0]) : 0;
};
var escapeBackslash = /\\/g;
var escapeQuote = /"/g;
function arrayEscape(x) {
  return x.replace(escapeBackslash, "\\\\").replace(escapeQuote, '\\"');
}
var arraySerializer = function arraySerializer2(xs, serializer, options, typarray) {
  if (Array.isArray(xs) === false)
    return xs;
  if (!xs.length)
    return "{}";
  const first = xs[0];
  const delimiter = typarray === 1020 ? ";" : ",";
  if (Array.isArray(first) && !first.type)
    return "{" + xs.map((x) => arraySerializer2(x, serializer, options, typarray)).join(delimiter) + "}";
  return "{" + xs.map((x) => {
    if (x === void 0) {
      x = options.transform.undefined;
      if (x === void 0)
        throw Errors.generic("UNDEFINED_VALUE", "Undefined values are not allowed");
    }
    return x === null ? "null" : '"' + arrayEscape(serializer ? serializer(x.type ? x.value : x) : "" + x) + '"';
  }).join(delimiter) + "}";
};
var arrayParserState = {
  i: 0,
  char: null,
  str: "",
  quoted: false,
  last: 0
};
var arrayParser = function arrayParser2(x, parser, typarray) {
  arrayParserState.i = arrayParserState.last = 0;
  return arrayParserLoop(arrayParserState, x, parser, typarray);
};
function arrayParserLoop(s, x, parser, typarray) {
  const xs = [];
  const delimiter = typarray === 1020 ? ";" : ",";
  for (; s.i < x.length; s.i++) {
    s.char = x[s.i];
    if (s.quoted) {
      if (s.char === "\\") {
        s.str += x[++s.i];
      } else if (s.char === '"') {
        xs.push(parser ? parser(s.str) : s.str);
        s.str = "";
        s.quoted = x[s.i + 1] === '"';
        s.last = s.i + 2;
      } else {
        s.str += s.char;
      }
    } else if (s.char === '"') {
      s.quoted = true;
    } else if (s.char === "{") {
      s.last = ++s.i;
      xs.push(arrayParserLoop(s, x, parser, typarray));
    } else if (s.char === "}") {
      s.quoted = false;
      s.last < s.i && xs.push(parser ? parser(x.slice(s.last, s.i)) : x.slice(s.last, s.i));
      s.last = s.i + 1;
      break;
    } else if (s.char === delimiter && s.p !== "}" && s.p !== '"') {
      xs.push(parser ? parser(x.slice(s.last, s.i)) : x.slice(s.last, s.i));
      s.last = s.i + 1;
    }
    s.p = s.char;
  }
  s.last < s.i && xs.push(parser ? parser(x.slice(s.last, s.i + 1)) : x.slice(s.last, s.i + 1));
  return xs;
}
var toCamel = (x) => {
  let str = x[0];
  for (let i = 1; i < x.length; i++)
    str += x[i] === "_" ? x[++i].toUpperCase() : x[i];
  return str;
};
var toPascal = (x) => {
  let str = x[0].toUpperCase();
  for (let i = 1; i < x.length; i++)
    str += x[i] === "_" ? x[++i].toUpperCase() : x[i];
  return str;
};
var toKebab = (x) => x.replace(/_/g, "-");
var fromCamel = (x) => x.replace(/([A-Z])/g, "_$1").toLowerCase();
var fromPascal = (x) => (x.slice(0, 1) + x.slice(1).replace(/([A-Z])/g, "_$1")).toLowerCase();
var fromKebab = (x) => x.replace(/-/g, "_");
function createJsonTransform(fn) {
  return function jsonTransform(x, column) {
    return typeof x === "object" && x !== null && (column.type === 114 || column.type === 3802) ? Array.isArray(x) ? x.map((x2) => jsonTransform(x2, column)) : Object.entries(x).reduce((acc, [k, v2]) => Object.assign(acc, { [fn(k)]: jsonTransform(v2, column) }), {}) : x;
  };
}
toCamel.column = { from: toCamel };
toCamel.value = { from: createJsonTransform(toCamel) };
fromCamel.column = { to: fromCamel };
var camel = { ...toCamel };
camel.column.to = fromCamel;
toPascal.column = { from: toPascal };
toPascal.value = { from: createJsonTransform(toPascal) };
fromPascal.column = { to: fromPascal };
var pascal = { ...toPascal };
pascal.column.to = fromPascal;
toKebab.column = { from: toKebab };
toKebab.value = { from: createJsonTransform(toKebab) };
fromKebab.column = { to: fromKebab };
var kebab = { ...toKebab };
kebab.column.to = fromKebab;

// node_modules/postgres/src/connection.js
import net from "net";
import tls from "tls";
import crypto5 from "crypto";
import Stream from "stream";
import { performance } from "perf_hooks";

// node_modules/postgres/src/result.js
var Result = class extends Array {
  constructor() {
    super();
    Object.defineProperties(this, {
      count: { value: null, writable: true },
      state: { value: null, writable: true },
      command: { value: null, writable: true },
      columns: { value: null, writable: true },
      statement: { value: null, writable: true }
    });
  }
  static get [Symbol.species]() {
    return Array;
  }
};

// node_modules/postgres/src/queue.js
var queue_default = Queue;
function Queue(initial = []) {
  let xs = initial.slice();
  let index = 0;
  return {
    get length() {
      return xs.length - index;
    },
    remove: (x) => {
      const index2 = xs.indexOf(x);
      return index2 === -1 ? null : (xs.splice(index2, 1), x);
    },
    push: (x) => (xs.push(x), x),
    shift: () => {
      const out = xs[index++];
      if (index === xs.length) {
        index = 0;
        xs = [];
      } else {
        xs[index - 1] = void 0;
      }
      return out;
    }
  };
}

// node_modules/postgres/src/bytes.js
var size = 256;
var buffer = Buffer.allocUnsafe(size);
var messages2 = "BCcDdEFfHPpQSX".split("").reduce((acc, x) => {
  const v2 = x.charCodeAt(0);
  acc[x] = () => {
    buffer[0] = v2;
    b.i = 5;
    return b;
  };
  return acc;
}, {});
var b = Object.assign(reset, messages2, {
  N: String.fromCharCode(0),
  i: 0,
  inc(x) {
    b.i += x;
    return b;
  },
  str(x) {
    const length = Buffer.byteLength(x);
    fit(length);
    b.i += buffer.write(x, b.i, length, "utf8");
    return b;
  },
  i16(x) {
    fit(2);
    buffer.writeUInt16BE(x, b.i);
    b.i += 2;
    return b;
  },
  i32(x, i) {
    if (i || i === 0) {
      buffer.writeUInt32BE(x, i);
      return b;
    }
    fit(4);
    buffer.writeUInt32BE(x, b.i);
    b.i += 4;
    return b;
  },
  z(x) {
    fit(x);
    buffer.fill(0, b.i, b.i + x);
    b.i += x;
    return b;
  },
  raw(x) {
    buffer = Buffer.concat([buffer.subarray(0, b.i), x]);
    b.i = buffer.length;
    return b;
  },
  end(at = 1) {
    buffer.writeUInt32BE(b.i - at, at);
    const out = buffer.subarray(0, b.i);
    b.i = 0;
    buffer = Buffer.allocUnsafe(size);
    return out;
  }
});
var bytes_default = b;
function fit(x) {
  if (buffer.length - b.i < x) {
    const prev = buffer, length = prev.length;
    buffer = Buffer.allocUnsafe(length + (length >> 1) + x);
    prev.copy(buffer);
  }
}
function reset() {
  b.i = 0;
  return b;
}

// node_modules/postgres/src/connection.js
var connection_default = Connection;
var uid = 1;
var Sync = bytes_default().S().end();
var Flush = bytes_default().H().end();
var SSLRequest = bytes_default().i32(8).i32(80877103).end(8);
var ExecuteUnnamed = Buffer.concat([bytes_default().E().str(bytes_default.N).i32(0).end(), Sync]);
var DescribeUnnamed = bytes_default().D().str("S").str(bytes_default.N).end();
var noop = () => {
};
var retryRoutines = /* @__PURE__ */ new Set([
  "FetchPreparedStatement",
  "RevalidateCachedQuery",
  "transformAssignedExpr"
]);
var errorFields = {
  83: "severity_local",
  // S
  86: "severity",
  // V
  67: "code",
  // C
  77: "message",
  // M
  68: "detail",
  // D
  72: "hint",
  // H
  80: "position",
  // P
  112: "internal_position",
  // p
  113: "internal_query",
  // q
  87: "where",
  // W
  115: "schema_name",
  // s
  116: "table_name",
  // t
  99: "column_name",
  // c
  100: "data type_name",
  // d
  110: "constraint_name",
  // n
  70: "file",
  // F
  76: "line",
  // L
  82: "routine"
  // R
};
function Connection(options, queues = {}, { onopen = noop, onend = noop, onclose = noop } = {}) {
  const {
    ssl,
    max,
    user,
    host,
    port,
    database,
    parsers: parsers2,
    transform,
    onnotice,
    onnotify,
    onparameter,
    max_pipeline,
    keep_alive,
    backoff: backoff2,
    target_session_attrs
  } = options;
  const sent = queue_default(), id = uid++, backend = { pid: null, secret: null }, idleTimer = timer(end, options.idle_timeout), lifeTimer = timer(end, options.max_lifetime), connectTimer = timer(connectTimedOut, options.connect_timeout);
  let socket = null, cancelMessage, result = new Result(), incoming = Buffer.alloc(0), needsTypes = options.fetch_types, backendParameters = {}, statements = {}, statementId = Math.random().toString(36).slice(2), statementCount = 1, closedDate = 0, remaining = 0, hostIndex = 0, retries = 0, length = 0, delay = 0, rows = 0, serverSignature = null, nextWriteTimer = null, terminated = false, incomings = null, results = null, initial = null, ending = null, stream = null, chunk = null, ended = null, nonce = null, query = null, final = null;
  const connection2 = {
    queue: queues.closed,
    idleTimer,
    connect(query2) {
      initial = query2 || true;
      reconnect();
    },
    terminate,
    execute,
    cancel,
    end,
    count: 0,
    id
  };
  queues.closed && queues.closed.push(connection2);
  return connection2;
  async function createSocket() {
    let x;
    try {
      x = options.socket ? await Promise.resolve(options.socket(options)) : new net.Socket();
    } catch (e) {
      error(e);
      return;
    }
    x.on("error", error);
    x.on("close", closed);
    x.on("drain", drain);
    return x;
  }
  async function cancel({ pid, secret }, resolve, reject) {
    try {
      cancelMessage = bytes_default().i32(16).i32(80877102).i32(pid).i32(secret).end(16);
      await connect();
      socket.once("error", reject);
      socket.once("close", resolve);
    } catch (error2) {
      reject(error2);
    }
  }
  function execute(q) {
    if (terminated)
      return queryError(q, Errors.connection("CONNECTION_DESTROYED", options));
    if (q.cancelled)
      return;
    try {
      q.state = backend;
      query ? sent.push(q) : (query = q, query.active = true);
      build(q);
      return write(toBuffer(q)) && !q.describeFirst && !q.cursorFn && sent.length < max_pipeline && (!q.options.onexecute || q.options.onexecute(connection2));
    } catch (error2) {
      sent.length === 0 && write(Sync);
      errored(error2);
      return true;
    }
  }
  function toBuffer(q) {
    if (q.parameters.length >= 65534)
      throw Errors.generic("MAX_PARAMETERS_EXCEEDED", "Max number of parameters (65534) exceeded");
    return q.options.simple ? bytes_default().Q().str(q.statement.string + bytes_default.N).end() : q.describeFirst ? Buffer.concat([describe(q), Flush]) : q.prepare ? q.prepared ? prepared(q) : Buffer.concat([describe(q), prepared(q)]) : unnamed(q);
  }
  function describe(q) {
    return Buffer.concat([
      Parse(q.statement.string, q.parameters, q.statement.types, q.statement.name),
      Describe("S", q.statement.name)
    ]);
  }
  function prepared(q) {
    return Buffer.concat([
      Bind(q.parameters, q.statement.types, q.statement.name, q.cursorName),
      q.cursorFn ? Execute("", q.cursorRows) : ExecuteUnnamed
    ]);
  }
  function unnamed(q) {
    return Buffer.concat([
      Parse(q.statement.string, q.parameters, q.statement.types),
      DescribeUnnamed,
      prepared(q)
    ]);
  }
  function build(q) {
    const parameters = [], types5 = [];
    const string = stringify(q, q.strings[0], q.args[0], parameters, types5, options);
    !q.tagged && q.args.forEach((x) => handleValue(x, parameters, types5, options));
    q.prepare = options.prepare && ("prepare" in q.options ? q.options.prepare : true);
    q.string = string;
    q.signature = q.prepare && types5 + string;
    q.onlyDescribe && delete statements[q.signature];
    q.parameters = q.parameters || parameters;
    q.prepared = q.prepare && q.signature in statements;
    q.describeFirst = q.onlyDescribe || parameters.length && !q.prepared;
    q.statement = q.prepared ? statements[q.signature] : { string, types: types5, name: q.prepare ? statementId + statementCount++ : "" };
    typeof options.debug === "function" && options.debug(id, string, parameters, types5);
  }
  function write(x, fn) {
    chunk = chunk ? Buffer.concat([chunk, x]) : Buffer.from(x);
    if (fn || chunk.length >= 1024)
      return nextWrite(fn);
    nextWriteTimer === null && (nextWriteTimer = setImmediate(nextWrite));
    return true;
  }
  function nextWrite(fn) {
    const x = socket.write(chunk, fn);
    nextWriteTimer !== null && clearImmediate(nextWriteTimer);
    chunk = nextWriteTimer = null;
    return x;
  }
  function connectTimedOut() {
    errored(Errors.connection("CONNECT_TIMEOUT", options, socket));
    socket.destroy();
  }
  async function secure() {
    write(SSLRequest);
    const canSSL = await new Promise((r) => socket.once("data", (x) => r(x[0] === 83)));
    if (!canSSL && ssl === "prefer")
      return connected();
    socket.removeAllListeners();
    socket = tls.connect({
      socket,
      servername: net.isIP(socket.host) ? void 0 : socket.host,
      ...ssl === "require" || ssl === "allow" || ssl === "prefer" ? { rejectUnauthorized: false } : ssl === "verify-full" ? {} : typeof ssl === "object" ? ssl : {}
    });
    socket.on("secureConnect", connected);
    socket.on("error", error);
    socket.on("close", closed);
    socket.on("drain", drain);
  }
  function drain() {
    !query && onopen(connection2);
  }
  function data(x) {
    if (incomings) {
      incomings.push(x);
      remaining -= x.length;
      if (remaining >= 0)
        return;
    }
    incoming = incomings ? Buffer.concat(incomings, length - remaining) : incoming.length === 0 ? x : Buffer.concat([incoming, x], incoming.length + x.length);
    while (incoming.length > 4) {
      length = incoming.readUInt32BE(1);
      if (length >= incoming.length) {
        remaining = length - incoming.length;
        incomings = [incoming];
        break;
      }
      try {
        handle(incoming.subarray(0, length + 1));
      } catch (e) {
        query && (query.cursorFn || query.describeFirst) && write(Sync);
        errored(e);
      }
      incoming = incoming.subarray(length + 1);
      remaining = 0;
      incomings = null;
    }
  }
  async function connect() {
    terminated = false;
    backendParameters = {};
    socket || (socket = await createSocket());
    if (!socket)
      return;
    connectTimer.start();
    if (options.socket)
      return ssl ? secure() : connected();
    socket.on("connect", ssl ? secure : connected);
    if (options.path)
      return socket.connect(options.path);
    socket.ssl = ssl;
    socket.connect(port[hostIndex], host[hostIndex]);
    socket.host = host[hostIndex];
    socket.port = port[hostIndex];
    hostIndex = (hostIndex + 1) % port.length;
  }
  function reconnect() {
    setTimeout(connect, closedDate ? closedDate + delay - performance.now() : 0);
  }
  function connected() {
    try {
      statements = {};
      needsTypes = options.fetch_types;
      statementId = Math.random().toString(36).slice(2);
      statementCount = 1;
      lifeTimer.start();
      socket.on("data", data);
      keep_alive && socket.setKeepAlive && socket.setKeepAlive(true, 1e3 * keep_alive);
      const s = StartupMessage();
      write(s);
    } catch (err) {
      error(err);
    }
  }
  function error(err) {
    if (connection2.queue === queues.connecting && options.host[retries + 1])
      return;
    errored(err);
    while (sent.length)
      queryError(sent.shift(), err);
  }
  function errored(err) {
    stream && (stream.destroy(err), stream = null);
    query && queryError(query, err);
    initial && (queryError(initial, err), initial = null);
  }
  function queryError(query2, err) {
    "query" in err || "parameters" in err || Object.defineProperties(err, {
      stack: { value: err.stack + query2.origin.replace(/.*\n/, "\n"), enumerable: options.debug },
      query: { value: query2.string, enumerable: options.debug },
      parameters: { value: query2.parameters, enumerable: options.debug },
      args: { value: query2.args, enumerable: options.debug },
      types: { value: query2.statement && query2.statement.types, enumerable: options.debug }
    });
    query2.reject(err);
  }
  function end() {
    return ending || (!connection2.reserved && onend(connection2), !connection2.reserved && !initial && !query && sent.length === 0 ? (terminate(), new Promise((r) => socket && socket.readyState !== "closed" ? socket.once("close", r) : r())) : ending = new Promise((r) => ended = r));
  }
  function terminate() {
    terminated = true;
    if (stream || query || initial || sent.length)
      error(Errors.connection("CONNECTION_DESTROYED", options));
    clearImmediate(nextWriteTimer);
    if (socket) {
      socket.removeListener("data", data);
      socket.removeListener("connect", connected);
      socket.readyState === "open" && socket.end(bytes_default().X().end());
    }
    ended && (ended(), ending = ended = null);
  }
  async function closed(hadError) {
    incoming = Buffer.alloc(0);
    remaining = 0;
    incomings = null;
    clearImmediate(nextWriteTimer);
    socket.removeListener("data", data);
    socket.removeListener("connect", connected);
    idleTimer.cancel();
    lifeTimer.cancel();
    connectTimer.cancel();
    socket.removeAllListeners();
    socket = null;
    if (initial)
      return reconnect();
    !hadError && (query || sent.length) && error(Errors.connection("CONNECTION_CLOSED", options, socket));
    closedDate = performance.now();
    hadError && options.shared.retries++;
    delay = (typeof backoff2 === "function" ? backoff2(options.shared.retries) : backoff2) * 1e3;
    onclose(connection2, Errors.connection("CONNECTION_CLOSED", options, socket));
  }
  function handle(xs, x = xs[0]) {
    (x === 68 ? DataRow : (
      // D
      x === 100 ? CopyData : (
        // d
        x === 65 ? NotificationResponse : (
          // A
          x === 83 ? ParameterStatus : (
            // S
            x === 90 ? ReadyForQuery : (
              // Z
              x === 67 ? CommandComplete : (
                // C
                x === 50 ? BindComplete : (
                  // 2
                  x === 49 ? ParseComplete : (
                    // 1
                    x === 116 ? ParameterDescription : (
                      // t
                      x === 84 ? RowDescription : (
                        // T
                        x === 82 ? Authentication : (
                          // R
                          x === 110 ? NoData : (
                            // n
                            x === 75 ? BackendKeyData : (
                              // K
                              x === 69 ? ErrorResponse : (
                                // E
                                x === 115 ? PortalSuspended : (
                                  // s
                                  x === 51 ? CloseComplete : (
                                    // 3
                                    x === 71 ? CopyInResponse : (
                                      // G
                                      x === 78 ? NoticeResponse : (
                                        // N
                                        x === 72 ? CopyOutResponse : (
                                          // H
                                          x === 99 ? CopyDone : (
                                            // c
                                            x === 73 ? EmptyQueryResponse : (
                                              // I
                                              x === 86 ? FunctionCallResponse : (
                                                // V
                                                x === 118 ? NegotiateProtocolVersion : (
                                                  // v
                                                  x === 87 ? CopyBothResponse : (
                                                    // W
                                                    /* c8 ignore next */
                                                    UnknownMessage
                                                  )
                                                )
                                              )
                                            )
                                          )
                                        )
                                      )
                                    )
                                  )
                                )
                              )
                            )
                          )
                        )
                      )
                    )
                  )
                )
              )
            )
          )
        )
      )
    ))(xs);
  }
  function DataRow(x) {
    let index = 7;
    let length2;
    let column;
    let value;
    const row = query.isRaw ? new Array(query.statement.columns.length) : {};
    for (let i = 0; i < query.statement.columns.length; i++) {
      column = query.statement.columns[i];
      length2 = x.readInt32BE(index);
      index += 4;
      value = length2 === -1 ? null : query.isRaw === true ? x.subarray(index, index += length2) : column.parser === void 0 ? x.toString("utf8", index, index += length2) : column.parser.array === true ? column.parser(x.toString("utf8", index + 1, index += length2)) : column.parser(x.toString("utf8", index, index += length2));
      query.isRaw ? row[i] = query.isRaw === true ? value : transform.value.from ? transform.value.from(value, column) : value : row[column.name] = transform.value.from ? transform.value.from(value, column) : value;
    }
    query.forEachFn ? query.forEachFn(transform.row.from ? transform.row.from(row) : row, result) : result[rows++] = transform.row.from ? transform.row.from(row) : row;
  }
  function ParameterStatus(x) {
    const [k, v2] = x.toString("utf8", 5, x.length - 1).split(bytes_default.N);
    backendParameters[k] = v2;
    if (options.parameters[k] !== v2) {
      options.parameters[k] = v2;
      onparameter && onparameter(k, v2);
    }
  }
  function ReadyForQuery(x) {
    query && query.options.simple && query.resolve(results || result);
    query = results = null;
    result = new Result();
    connectTimer.cancel();
    if (initial) {
      if (target_session_attrs) {
        if (!backendParameters.in_hot_standby || !backendParameters.default_transaction_read_only)
          return fetchState();
        else if (tryNext(target_session_attrs, backendParameters))
          return terminate();
      }
      if (needsTypes) {
        initial === true && (initial = null);
        return fetchArrayTypes();
      }
      initial !== true && execute(initial);
      options.shared.retries = retries = 0;
      initial = null;
      return;
    }
    while (sent.length && (query = sent.shift()) && (query.active = true, query.cancelled))
      Connection(options).cancel(query.state, query.cancelled.resolve, query.cancelled.reject);
    if (query)
      return;
    connection2.reserved ? !connection2.reserved.release && x[5] === 73 ? ending ? terminate() : (connection2.reserved = null, onopen(connection2)) : connection2.reserved() : ending ? terminate() : onopen(connection2);
  }
  function CommandComplete(x) {
    rows = 0;
    for (let i = x.length - 1; i > 0; i--) {
      if (x[i] === 32 && x[i + 1] < 58 && result.count === null)
        result.count = +x.toString("utf8", i + 1, x.length - 1);
      if (x[i - 1] >= 65) {
        result.command = x.toString("utf8", 5, i);
        result.state = backend;
        break;
      }
    }
    final && (final(), final = null);
    if (result.command === "BEGIN" && max !== 1 && !connection2.reserved)
      return errored(Errors.generic("UNSAFE_TRANSACTION", "Only use sql.begin, sql.reserved or max: 1"));
    if (query.options.simple)
      return BindComplete();
    if (query.cursorFn) {
      result.count && query.cursorFn(result);
      write(Sync);
    }
    query.resolve(result);
  }
  function ParseComplete() {
    query.parsing = false;
  }
  function BindComplete() {
    !result.statement && (result.statement = query.statement);
    result.columns = query.statement.columns;
  }
  function ParameterDescription(x) {
    const length2 = x.readUInt16BE(5);
    for (let i = 0; i < length2; ++i)
      !query.statement.types[i] && (query.statement.types[i] = x.readUInt32BE(7 + i * 4));
    query.prepare && (statements[query.signature] = query.statement);
    query.describeFirst && !query.onlyDescribe && (write(prepared(query)), query.describeFirst = false);
  }
  function RowDescription(x) {
    if (result.command) {
      results = results || [result];
      results.push(result = new Result());
      result.count = null;
      query.statement.columns = null;
    }
    const length2 = x.readUInt16BE(5);
    let index = 7;
    let start;
    query.statement.columns = Array(length2);
    for (let i = 0; i < length2; ++i) {
      start = index;
      while (x[index++] !== 0) ;
      const table = x.readUInt32BE(index);
      const number = x.readUInt16BE(index + 4);
      const type = x.readUInt32BE(index + 6);
      query.statement.columns[i] = {
        name: transform.column.from ? transform.column.from(x.toString("utf8", start, index - 1)) : x.toString("utf8", start, index - 1),
        parser: parsers2[type],
        table,
        number,
        type
      };
      index += 18;
    }
    result.statement = query.statement;
    if (query.onlyDescribe)
      return query.resolve(query.statement), write(Sync);
  }
  async function Authentication(x, type = x.readUInt32BE(5)) {
    (type === 3 ? AuthenticationCleartextPassword : type === 5 ? AuthenticationMD5Password : type === 10 ? SASL : type === 11 ? SASLContinue : type === 12 ? SASLFinal : type !== 0 ? UnknownAuth : noop)(x, type);
  }
  async function AuthenticationCleartextPassword() {
    const payload = await Pass();
    write(
      bytes_default().p().str(payload).z(1).end()
    );
  }
  async function AuthenticationMD5Password(x) {
    const payload = "md5" + await md5(
      Buffer.concat([
        Buffer.from(await md5(await Pass() + user)),
        x.subarray(9)
      ])
    );
    write(
      bytes_default().p().str(payload).z(1).end()
    );
  }
  async function SASL() {
    nonce = (await crypto5.randomBytes(18)).toString("base64");
    bytes_default().p().str("SCRAM-SHA-256" + bytes_default.N);
    const i = bytes_default.i;
    write(bytes_default.inc(4).str("n,,n=*,r=" + nonce).i32(bytes_default.i - i - 4, i).end());
  }
  async function SASLContinue(x) {
    const res = x.toString("utf8", 9).split(",").reduce((acc, x2) => (acc[x2[0]] = x2.slice(2), acc), {});
    const saltedPassword = await crypto5.pbkdf2Sync(
      await Pass(),
      Buffer.from(res.s, "base64"),
      parseInt(res.i),
      32,
      "sha256"
    );
    const clientKey = await hmac(saltedPassword, "Client Key");
    const auth2 = "n=*,r=" + nonce + ",r=" + res.r + ",s=" + res.s + ",i=" + res.i + ",c=biws,r=" + res.r;
    serverSignature = (await hmac(await hmac(saltedPassword, "Server Key"), auth2)).toString("base64");
    const payload = "c=biws,r=" + res.r + ",p=" + xor(
      clientKey,
      Buffer.from(await hmac(await sha256(clientKey), auth2))
    ).toString("base64");
    write(
      bytes_default().p().str(payload).end()
    );
  }
  function SASLFinal(x) {
    if (x.toString("utf8", 9).split(bytes_default.N, 1)[0].slice(2) === serverSignature)
      return;
    errored(Errors.generic("SASL_SIGNATURE_MISMATCH", "The server did not return the correct signature"));
    socket.destroy();
  }
  function Pass() {
    return Promise.resolve(
      typeof options.pass === "function" ? options.pass() : options.pass
    );
  }
  function NoData() {
    result.statement = query.statement;
    result.statement.columns = [];
    if (query.onlyDescribe)
      return query.resolve(query.statement), write(Sync);
  }
  function BackendKeyData(x) {
    backend.pid = x.readUInt32BE(5);
    backend.secret = x.readUInt32BE(9);
  }
  async function fetchArrayTypes() {
    needsTypes = false;
    const types5 = await new Query([`
      select b.oid, b.typarray
      from pg_catalog.pg_type a
      left join pg_catalog.pg_type b on b.oid = a.typelem
      where a.typcategory = 'A'
      group by b.oid, b.typarray
      order by b.oid
    `], [], execute);
    types5.forEach(({ oid, typarray }) => addArrayType(oid, typarray));
  }
  function addArrayType(oid, typarray) {
    if (!!options.parsers[typarray] && !!options.serializers[typarray]) return;
    const parser = options.parsers[oid];
    options.shared.typeArrayMap[oid] = typarray;
    options.parsers[typarray] = (xs) => arrayParser(xs, parser, typarray);
    options.parsers[typarray].array = true;
    options.serializers[typarray] = (xs) => arraySerializer(xs, options.serializers[oid], options, typarray);
  }
  function tryNext(x, xs) {
    return x === "read-write" && xs.default_transaction_read_only === "on" || x === "read-only" && xs.default_transaction_read_only === "off" || x === "primary" && xs.in_hot_standby === "on" || x === "standby" && xs.in_hot_standby === "off" || x === "prefer-standby" && xs.in_hot_standby === "off" && options.host[retries];
  }
  function fetchState() {
    const query2 = new Query([`
      show transaction_read_only;
      select pg_catalog.pg_is_in_recovery()
    `], [], execute, null, { simple: true });
    query2.resolve = ([[a], [b2]]) => {
      backendParameters.default_transaction_read_only = a.transaction_read_only;
      backendParameters.in_hot_standby = b2.pg_is_in_recovery ? "on" : "off";
    };
    query2.execute();
  }
  function ErrorResponse(x) {
    query && (query.cursorFn || query.describeFirst) && write(Sync);
    const error2 = Errors.postgres(parseError(x));
    query && query.retried ? errored(query.retried) : query && query.prepared && retryRoutines.has(error2.routine) ? retry(query, error2) : errored(error2);
  }
  function retry(q, error2) {
    delete statements[q.signature];
    q.retried = error2;
    execute(q);
  }
  function NotificationResponse(x) {
    if (!onnotify)
      return;
    let index = 9;
    while (x[index++] !== 0) ;
    onnotify(
      x.toString("utf8", 9, index - 1),
      x.toString("utf8", index, x.length - 1)
    );
  }
  async function PortalSuspended() {
    try {
      const x = await Promise.resolve(query.cursorFn(result));
      rows = 0;
      x === CLOSE ? write(Close(query.portal)) : (result = new Result(), write(Execute("", query.cursorRows)));
    } catch (err) {
      write(Sync);
      query.reject(err);
    }
  }
  function CloseComplete() {
    result.count && query.cursorFn(result);
    query.resolve(result);
  }
  function CopyInResponse() {
    stream = new Stream.Writable({
      autoDestroy: true,
      write(chunk2, encoding, callback) {
        socket.write(bytes_default().d().raw(chunk2).end(), callback);
      },
      destroy(error2, callback) {
        callback(error2);
        socket.write(bytes_default().f().str(error2 + bytes_default.N).end());
        stream = null;
      },
      final(callback) {
        socket.write(bytes_default().c().end());
        final = callback;
      }
    });
    query.resolve(stream);
  }
  function CopyOutResponse() {
    stream = new Stream.Readable({
      read() {
        socket.resume();
      }
    });
    query.resolve(stream);
  }
  function CopyBothResponse() {
    stream = new Stream.Duplex({
      autoDestroy: true,
      read() {
        socket.resume();
      },
      /* c8 ignore next 11 */
      write(chunk2, encoding, callback) {
        socket.write(bytes_default().d().raw(chunk2).end(), callback);
      },
      destroy(error2, callback) {
        callback(error2);
        socket.write(bytes_default().f().str(error2 + bytes_default.N).end());
        stream = null;
      },
      final(callback) {
        socket.write(bytes_default().c().end());
        final = callback;
      }
    });
    query.resolve(stream);
  }
  function CopyData(x) {
    stream && (stream.push(x.subarray(5)) || socket.pause());
  }
  function CopyDone() {
    stream && stream.push(null);
    stream = null;
  }
  function NoticeResponse(x) {
    onnotice ? onnotice(parseError(x)) : console.log(parseError(x));
  }
  function EmptyQueryResponse() {
  }
  function FunctionCallResponse() {
    errored(Errors.notSupported("FunctionCallResponse"));
  }
  function NegotiateProtocolVersion() {
    errored(Errors.notSupported("NegotiateProtocolVersion"));
  }
  function UnknownMessage(x) {
    console.error("Postgres.js : Unknown Message:", x[0]);
  }
  function UnknownAuth(x, type) {
    console.error("Postgres.js : Unknown Auth:", type);
  }
  function Bind(parameters, types5, statement = "", portal = "") {
    let prev, type;
    bytes_default().B().str(portal + bytes_default.N).str(statement + bytes_default.N).i16(0).i16(parameters.length);
    parameters.forEach((x, i) => {
      if (x === null)
        return bytes_default.i32(4294967295);
      type = types5[i];
      parameters[i] = x = type in options.serializers ? options.serializers[type](x) : "" + x;
      prev = bytes_default.i;
      bytes_default.inc(4).str(x).i32(bytes_default.i - prev - 4, prev);
    });
    bytes_default.i16(0);
    return bytes_default.end();
  }
  function Parse(str, parameters, types5, name = "") {
    bytes_default().P().str(name + bytes_default.N).str(str + bytes_default.N).i16(parameters.length);
    parameters.forEach((x, i) => bytes_default.i32(types5[i] || 0));
    return bytes_default.end();
  }
  function Describe(x, name = "") {
    return bytes_default().D().str(x).str(name + bytes_default.N).end();
  }
  function Execute(portal = "", rows2 = 0) {
    return Buffer.concat([
      bytes_default().E().str(portal + bytes_default.N).i32(rows2).end(),
      Flush
    ]);
  }
  function Close(portal = "") {
    return Buffer.concat([
      bytes_default().C().str("P").str(portal + bytes_default.N).end(),
      bytes_default().S().end()
    ]);
  }
  function StartupMessage() {
    return cancelMessage || bytes_default().inc(4).i16(3).z(2).str(
      Object.entries(Object.assign(
        {
          user,
          database,
          client_encoding: "UTF8"
        },
        options.connection
      )).filter(([, v2]) => v2).map(([k, v2]) => k + bytes_default.N + v2).join(bytes_default.N)
    ).z(2).end(0);
  }
}
function parseError(x) {
  const error = {};
  let start = 5;
  for (let i = 5; i < x.length - 1; i++) {
    if (x[i] === 0) {
      error[errorFields[x[start]]] = x.toString("utf8", start + 1, i);
      start = i + 1;
    }
  }
  return error;
}
function md5(x) {
  return crypto5.createHash("md5").update(x).digest("hex");
}
function hmac(key, x) {
  return crypto5.createHmac("sha256", key).update(x).digest();
}
function sha256(x) {
  return crypto5.createHash("sha256").update(x).digest();
}
function xor(a, b2) {
  const length = Math.max(a.length, b2.length);
  const buffer2 = Buffer.allocUnsafe(length);
  for (let i = 0; i < length; i++)
    buffer2[i] = a[i] ^ b2[i];
  return buffer2;
}
function timer(fn, seconds) {
  seconds = typeof seconds === "function" ? seconds() : seconds;
  if (!seconds)
    return { cancel: noop, start: noop };
  let timer2;
  return {
    cancel() {
      timer2 && (clearTimeout(timer2), timer2 = null);
    },
    start() {
      timer2 && clearTimeout(timer2);
      timer2 = setTimeout(done, seconds * 1e3, arguments);
    }
  };
  function done(args) {
    fn.apply(null, args);
    timer2 = null;
  }
}

// node_modules/postgres/src/subscribe.js
var noop2 = () => {
};
function Subscribe(postgres2, options) {
  const subscribers = /* @__PURE__ */ new Map(), slot = "postgresjs_" + Math.random().toString(36).slice(2), state = {};
  let connection2, stream, ended = false;
  const sql = subscribe.sql = postgres2({
    ...options,
    transform: { column: {}, value: {}, row: {} },
    max: 1,
    fetch_types: false,
    idle_timeout: null,
    max_lifetime: null,
    connection: {
      ...options.connection,
      replication: "database"
    },
    onclose: async function() {
      if (ended)
        return;
      stream = null;
      state.pid = state.secret = void 0;
      connected(await init(sql, slot, options.publications));
      subscribers.forEach((event) => event.forEach(({ onsubscribe }) => onsubscribe()));
    },
    no_subscribe: true
  });
  const end = sql.end, close = sql.close;
  sql.end = async () => {
    ended = true;
    stream && await new Promise((r) => (stream.once("close", r), stream.end()));
    return end();
  };
  sql.close = async () => {
    stream && await new Promise((r) => (stream.once("close", r), stream.end()));
    return close();
  };
  return subscribe;
  async function subscribe(event, fn, onsubscribe = noop2, onerror = noop2) {
    event = parseEvent(event);
    if (!connection2)
      connection2 = init(sql, slot, options.publications);
    const subscriber = { fn, onsubscribe };
    const fns = subscribers.has(event) ? subscribers.get(event).add(subscriber) : subscribers.set(event, /* @__PURE__ */ new Set([subscriber])).get(event);
    const unsubscribe = () => {
      fns.delete(subscriber);
      fns.size === 0 && subscribers.delete(event);
    };
    return connection2.then((x) => {
      connected(x);
      onsubscribe();
      stream && stream.on("error", onerror);
      return { unsubscribe, state, sql };
    });
  }
  function connected(x) {
    stream = x.stream;
    state.pid = x.state.pid;
    state.secret = x.state.secret;
  }
  async function init(sql2, slot2, publications) {
    if (!publications)
      throw new Error("Missing publication names");
    const xs = await sql2.unsafe(
      `CREATE_REPLICATION_SLOT ${slot2} TEMPORARY LOGICAL pgoutput NOEXPORT_SNAPSHOT`
    );
    const [x] = xs;
    const stream2 = await sql2.unsafe(
      `START_REPLICATION SLOT ${slot2} LOGICAL ${x.consistent_point} (proto_version '1', publication_names '${publications}')`
    ).writable();
    const state2 = {
      lsn: Buffer.concat(x.consistent_point.split("/").map((x2) => Buffer.from(("00000000" + x2).slice(-8), "hex")))
    };
    stream2.on("data", data);
    stream2.on("error", error);
    stream2.on("close", sql2.close);
    return { stream: stream2, state: xs.state };
    function error(e) {
      console.error("Unexpected error during logical streaming - reconnecting", e);
    }
    function data(x2) {
      if (x2[0] === 119) {
        parse3(x2.subarray(25), state2, sql2.options.parsers, handle, options.transform);
      } else if (x2[0] === 107 && x2[17]) {
        state2.lsn = x2.subarray(1, 9);
        pong();
      }
    }
    function handle(a, b2) {
      const path = b2.relation.schema + "." + b2.relation.table;
      call("*", a, b2);
      call("*:" + path, a, b2);
      b2.relation.keys.length && call("*:" + path + "=" + b2.relation.keys.map((x2) => a[x2.name]), a, b2);
      call(b2.command, a, b2);
      call(b2.command + ":" + path, a, b2);
      b2.relation.keys.length && call(b2.command + ":" + path + "=" + b2.relation.keys.map((x2) => a[x2.name]), a, b2);
    }
    function pong() {
      const x2 = Buffer.alloc(34);
      x2[0] = "r".charCodeAt(0);
      x2.fill(state2.lsn, 1);
      x2.writeBigInt64BE(BigInt(Date.now() - Date.UTC(2e3, 0, 1)) * BigInt(1e3), 25);
      stream2.write(x2);
    }
  }
  function call(x, a, b2) {
    subscribers.has(x) && subscribers.get(x).forEach(({ fn }) => fn(a, b2, x));
  }
}
function Time(x) {
  return new Date(Date.UTC(2e3, 0, 1) + Number(x / BigInt(1e3)));
}
function parse3(x, state, parsers2, handle, transform) {
  const char = (acc, [k, v2]) => (acc[k.charCodeAt(0)] = v2, acc);
  Object.entries({
    R: (x2) => {
      let i = 1;
      const r = state[x2.readUInt32BE(i)] = {
        schema: x2.toString("utf8", i += 4, i = x2.indexOf(0, i)) || "pg_catalog",
        table: x2.toString("utf8", i + 1, i = x2.indexOf(0, i + 1)),
        columns: Array(x2.readUInt16BE(i += 2)),
        keys: []
      };
      i += 2;
      let columnIndex = 0, column;
      while (i < x2.length) {
        column = r.columns[columnIndex++] = {
          key: x2[i++],
          name: transform.column.from ? transform.column.from(x2.toString("utf8", i, i = x2.indexOf(0, i))) : x2.toString("utf8", i, i = x2.indexOf(0, i)),
          type: x2.readUInt32BE(i += 1),
          parser: parsers2[x2.readUInt32BE(i)],
          atttypmod: x2.readUInt32BE(i += 4)
        };
        column.key && r.keys.push(column);
        i += 4;
      }
    },
    Y: () => {
    },
    // Type
    O: () => {
    },
    // Origin
    B: (x2) => {
      state.date = Time(x2.readBigInt64BE(9));
      state.lsn = x2.subarray(1, 9);
    },
    I: (x2) => {
      let i = 1;
      const relation = state[x2.readUInt32BE(i)];
      const { row } = tuples(x2, relation.columns, i += 7, transform);
      handle(row, {
        command: "insert",
        relation
      });
    },
    D: (x2) => {
      let i = 1;
      const relation = state[x2.readUInt32BE(i)];
      i += 4;
      const key = x2[i] === 75;
      handle(
        key || x2[i] === 79 ? tuples(x2, relation.columns, i += 3, transform).row : null,
        {
          command: "delete",
          relation,
          key
        }
      );
    },
    U: (x2) => {
      let i = 1;
      const relation = state[x2.readUInt32BE(i)];
      i += 4;
      const key = x2[i] === 75;
      const xs = key || x2[i] === 79 ? tuples(x2, relation.columns, i += 3, transform) : null;
      xs && (i = xs.i);
      const { row } = tuples(x2, relation.columns, i + 3, transform);
      handle(row, {
        command: "update",
        relation,
        key,
        old: xs && xs.row
      });
    },
    T: () => {
    },
    // Truncate,
    C: () => {
    }
    // Commit
  }).reduce(char, {})[x[0]](x);
}
function tuples(x, columns, xi, transform) {
  let type, column, value;
  const row = transform.raw ? new Array(columns.length) : {};
  for (let i = 0; i < columns.length; i++) {
    type = x[xi++];
    column = columns[i];
    value = type === 110 ? null : type === 117 ? void 0 : column.parser === void 0 ? x.toString("utf8", xi + 4, xi += 4 + x.readUInt32BE(xi)) : column.parser.array === true ? column.parser(x.toString("utf8", xi + 5, xi += 4 + x.readUInt32BE(xi))) : column.parser(x.toString("utf8", xi + 4, xi += 4 + x.readUInt32BE(xi)));
    transform.raw ? row[i] = transform.raw === true ? value : transform.value.from ? transform.value.from(value, column) : value : row[column.name] = transform.value.from ? transform.value.from(value, column) : value;
  }
  return { i: xi, row: transform.row.from ? transform.row.from(row) : row };
}
function parseEvent(x) {
  const xs = x.match(/^(\*|insert|update|delete)?:?([^.]+?\.?[^=]+)?=?(.+)?/i) || [];
  if (!xs)
    throw new Error("Malformed subscribe pattern: " + x);
  const [, command, path, key] = xs;
  return (command || "*") + (path ? ":" + (path.indexOf(".") === -1 ? "public." + path : path) : "") + (key ? "=" + key : "");
}

// node_modules/postgres/src/large.js
import Stream2 from "stream";
function largeObject(sql, oid, mode = 131072 | 262144) {
  return new Promise(async (resolve, reject) => {
    await sql.begin(async (sql2) => {
      let finish;
      !oid && ([{ oid }] = await sql2`select lo_creat(-1) as oid`);
      const [{ fd }] = await sql2`select lo_open(${oid}, ${mode}) as fd`;
      const lo = {
        writable,
        readable,
        close: () => sql2`select lo_close(${fd})`.then(finish),
        tell: () => sql2`select lo_tell64(${fd})`,
        read: (x) => sql2`select loread(${fd}, ${x}) as data`,
        write: (x) => sql2`select lowrite(${fd}, ${x})`,
        truncate: (x) => sql2`select lo_truncate64(${fd}, ${x})`,
        seek: (x, whence = 0) => sql2`select lo_lseek64(${fd}, ${x}, ${whence})`,
        size: () => sql2`
          select
            lo_lseek64(${fd}, location, 0) as position,
            seek.size
          from (
            select
              lo_lseek64($1, 0, 2) as size,
              tell.location
            from (select lo_tell64($1) as location) tell
          ) seek
        `
      };
      resolve(lo);
      return new Promise(async (r) => finish = r);
      async function readable({
        highWaterMark = 2048 * 8,
        start = 0,
        end = Infinity
      } = {}) {
        let max = end - start;
        start && await lo.seek(start);
        return new Stream2.Readable({
          highWaterMark,
          async read(size2) {
            const l = size2 > max ? size2 - max : size2;
            max -= size2;
            const [{ data }] = await lo.read(l);
            this.push(data);
            if (data.length < size2)
              this.push(null);
          }
        });
      }
      async function writable({
        highWaterMark = 2048 * 8,
        start = 0
      } = {}) {
        start && await lo.seek(start);
        return new Stream2.Writable({
          highWaterMark,
          write(chunk, encoding, callback) {
            lo.write(chunk).then(() => callback(), callback);
          }
        });
      }
    }).catch(reject);
  });
}

// node_modules/postgres/src/index.js
Object.assign(Postgres, {
  PostgresError,
  toPascal,
  pascal,
  toCamel,
  camel,
  toKebab,
  kebab,
  fromPascal,
  fromCamel,
  fromKebab,
  BigInt: {
    to: 20,
    from: [20],
    parse: (x) => BigInt(x),
    // eslint-disable-line
    serialize: (x) => x.toString()
  }
});
var src_default = Postgres;
function Postgres(a, b2) {
  const options = parseOptions(a, b2), subscribe = options.no_subscribe || Subscribe(Postgres, { ...options });
  let ending = false;
  const queries = queue_default(), connecting = queue_default(), reserved = queue_default(), closed = queue_default(), ended = queue_default(), open = queue_default(), busy = queue_default(), full = queue_default(), queues = { connecting, reserved, closed, ended, open, busy, full };
  const connections = [...Array(options.max)].map(() => connection_default(options, queues, { onopen, onend, onclose }));
  const sql = Sql(handler);
  Object.assign(sql, {
    get parameters() {
      return options.parameters;
    },
    largeObject: largeObject.bind(null, sql),
    subscribe,
    CLOSE,
    END: CLOSE,
    PostgresError,
    options,
    reserve,
    listen,
    begin,
    close,
    end
  });
  return sql;
  function Sql(handler2) {
    handler2.debug = options.debug;
    Object.entries(options.types).reduce((acc, [name, type]) => {
      acc[name] = (x) => new Parameter(x, type.to);
      return acc;
    }, typed);
    Object.assign(sql2, {
      types: typed,
      typed,
      unsafe,
      notify: notify2,
      array,
      json,
      file
    });
    return sql2;
    function typed(value, type) {
      return new Parameter(value, type);
    }
    function sql2(strings, ...args) {
      const query = strings && Array.isArray(strings.raw) ? new Query(strings, args, handler2, cancel) : typeof strings === "string" && !args.length ? new Identifier(options.transform.column.to ? options.transform.column.to(strings) : strings) : new Builder(strings, args);
      return query;
    }
    function unsafe(string, args = [], options2 = {}) {
      arguments.length === 2 && !Array.isArray(args) && (options2 = args, args = []);
      const query = new Query([string], args, handler2, cancel, {
        prepare: false,
        ...options2,
        simple: "simple" in options2 ? options2.simple : args.length === 0
      });
      return query;
    }
    function file(path, args = [], options2 = {}) {
      arguments.length === 2 && !Array.isArray(args) && (options2 = args, args = []);
      const query = new Query([], args, (query2) => {
        fs.readFile(path, "utf8", (err, string) => {
          if (err)
            return query2.reject(err);
          query2.strings = [string];
          handler2(query2);
        });
      }, cancel, {
        ...options2,
        simple: "simple" in options2 ? options2.simple : args.length === 0
      });
      return query;
    }
  }
  async function listen(name, fn, onlisten) {
    const listener = { fn, onlisten };
    const sql2 = listen.sql || (listen.sql = Postgres({
      ...options,
      max: 1,
      idle_timeout: null,
      max_lifetime: null,
      fetch_types: false,
      onclose() {
        Object.entries(listen.channels).forEach(([name2, { listeners }]) => {
          delete listen.channels[name2];
          Promise.all(listeners.map((l) => listen(name2, l.fn, l.onlisten).catch(() => {
          })));
        });
      },
      onnotify(c, x) {
        c in listen.channels && listen.channels[c].listeners.forEach((l) => l.fn(x));
      }
    }));
    const channels = listen.channels || (listen.channels = {}), exists = name in channels;
    if (exists) {
      channels[name].listeners.push(listener);
      const result2 = await channels[name].result;
      listener.onlisten && listener.onlisten();
      return { state: result2.state, unlisten };
    }
    channels[name] = { result: sql2`listen ${sql2.unsafe('"' + name.replace(/"/g, '""') + '"')}`, listeners: [listener] };
    const result = await channels[name].result;
    listener.onlisten && listener.onlisten();
    return { state: result.state, unlisten };
    async function unlisten() {
      if (name in channels === false)
        return;
      channels[name].listeners = channels[name].listeners.filter((x) => x !== listener);
      if (channels[name].listeners.length)
        return;
      delete channels[name];
      return sql2`unlisten ${sql2.unsafe('"' + name.replace(/"/g, '""') + '"')}`;
    }
  }
  async function notify2(channel, payload) {
    return await sql`select pg_notify(${channel}, ${"" + payload})`;
  }
  async function reserve() {
    const queue = queue_default();
    const c = open.length ? open.shift() : await new Promise((r) => {
      queries.push({ reserve: r });
      closed.length && connect(closed.shift());
    });
    move(c, reserved);
    c.reserved = () => queue.length ? c.execute(queue.shift()) : move(c, reserved);
    c.reserved.release = true;
    const sql2 = Sql(handler2);
    sql2.release = () => {
      c.reserved = null;
      onopen(c);
    };
    return sql2;
    function handler2(q) {
      c.queue === full ? queue.push(q) : c.execute(q) || move(c, full);
    }
  }
  async function begin(options2, fn) {
    !fn && (fn = options2, options2 = "");
    const queries2 = queue_default();
    let savepoints = 0, connection2, prepare = null;
    try {
      await sql.unsafe("begin " + options2.replace(/[^a-z ]/ig, ""), [], { onexecute }).execute();
      return await Promise.race([
        scope(connection2, fn),
        new Promise((_, reject) => connection2.onclose = reject)
      ]);
    } catch (error) {
      throw error;
    }
    async function scope(c, fn2, name) {
      const sql2 = Sql(handler2);
      sql2.savepoint = savepoint;
      sql2.prepare = (x) => prepare = x.replace(/[^a-z0-9$-_. ]/gi);
      let uncaughtError, result;
      name && await sql2`savepoint ${sql2(name)}`;
      try {
        result = await new Promise((resolve, reject) => {
          const x = fn2(sql2);
          Promise.resolve(Array.isArray(x) ? Promise.all(x) : x).then(resolve, reject);
        });
        if (uncaughtError)
          throw uncaughtError;
      } catch (e) {
        await (name ? sql2`rollback to ${sql2(name)}` : sql2`rollback`);
        throw e instanceof PostgresError && e.code === "25P02" && uncaughtError || e;
      }
      if (!name) {
        prepare ? await sql2`prepare transaction '${sql2.unsafe(prepare)}'` : await sql2`commit`;
      }
      return result;
      function savepoint(name2, fn3) {
        if (name2 && Array.isArray(name2.raw))
          return savepoint((sql3) => sql3.apply(sql3, arguments));
        arguments.length === 1 && (fn3 = name2, name2 = null);
        return scope(c, fn3, "s" + savepoints++ + (name2 ? "_" + name2 : ""));
      }
      function handler2(q) {
        q.catch((e) => uncaughtError || (uncaughtError = e));
        c.queue === full ? queries2.push(q) : c.execute(q) || move(c, full);
      }
    }
    function onexecute(c) {
      connection2 = c;
      move(c, reserved);
      c.reserved = () => queries2.length ? c.execute(queries2.shift()) : move(c, reserved);
    }
  }
  function move(c, queue) {
    c.queue.remove(c);
    queue.push(c);
    c.queue = queue;
    queue === open ? c.idleTimer.start() : c.idleTimer.cancel();
    return c;
  }
  function json(x) {
    return new Parameter(x, 3802);
  }
  function array(x, type) {
    if (!Array.isArray(x))
      return array(Array.from(arguments));
    return new Parameter(x, type || (x.length ? inferType(x) || 25 : 0), options.shared.typeArrayMap);
  }
  function handler(query) {
    if (ending)
      return query.reject(Errors.connection("CONNECTION_ENDED", options, options));
    if (open.length)
      return go(open.shift(), query);
    if (closed.length)
      return connect(closed.shift(), query);
    busy.length ? go(busy.shift(), query) : queries.push(query);
  }
  function go(c, query) {
    return c.execute(query) ? move(c, busy) : move(c, full);
  }
  function cancel(query) {
    return new Promise((resolve, reject) => {
      query.state ? query.active ? connection_default(options).cancel(query.state, resolve, reject) : query.cancelled = { resolve, reject } : (queries.remove(query), query.cancelled = true, query.reject(Errors.generic("57014", "canceling statement due to user request")), resolve());
    });
  }
  async function end({ timeout = null } = {}) {
    if (ending)
      return ending;
    await 1;
    let timer2;
    return ending = Promise.race([
      new Promise((r) => timeout !== null && (timer2 = setTimeout(destroy, timeout * 1e3, r))),
      Promise.all(connections.map((c) => c.end()).concat(
        listen.sql ? listen.sql.end({ timeout: 0 }) : [],
        subscribe.sql ? subscribe.sql.end({ timeout: 0 }) : []
      ))
    ]).then(() => clearTimeout(timer2));
  }
  async function close() {
    await Promise.all(connections.map((c) => c.end()));
  }
  async function destroy(resolve) {
    await Promise.all(connections.map((c) => c.terminate()));
    while (queries.length)
      queries.shift().reject(Errors.connection("CONNECTION_DESTROYED", options));
    resolve();
  }
  function connect(c, query) {
    move(c, connecting);
    c.connect(query);
    return c;
  }
  function onend(c) {
    move(c, ended);
  }
  function onopen(c) {
    if (queries.length === 0)
      return move(c, open);
    let max = Math.ceil(queries.length / (connecting.length + 1)), ready = true;
    while (ready && queries.length && max-- > 0) {
      const query = queries.shift();
      if (query.reserve)
        return query.reserve(c);
      ready = c.execute(query);
    }
    ready ? move(c, busy) : move(c, full);
  }
  function onclose(c, e) {
    move(c, closed);
    c.reserved = null;
    c.onclose && (c.onclose(e), c.onclose = null);
    options.onclose && options.onclose(c.id);
    queries.length && connect(c, queries.shift());
  }
}
function parseOptions(a, b2) {
  if (a && a.shared)
    return a;
  const env = process.env, o = (!a || typeof a === "string" ? b2 : a) || {}, { url, multihost } = parseUrl(a), query = [...url.searchParams].reduce((a2, [b3, c]) => (a2[b3] = c, a2), {}), host = o.hostname || o.host || multihost || url.hostname || env.PGHOST || "localhost", port = o.port || url.port || env.PGPORT || 5432, user = o.user || o.username || url.username || env.PGUSERNAME || env.PGUSER || osUsername();
  o.no_prepare && (o.prepare = false);
  query.sslmode && (query.ssl = query.sslmode, delete query.sslmode);
  "timeout" in o && (console.log("The timeout option is deprecated, use idle_timeout instead"), o.idle_timeout = o.timeout);
  query.sslrootcert === "system" && (query.ssl = "verify-full");
  const ints = ["idle_timeout", "connect_timeout", "max_lifetime", "max_pipeline", "backoff", "keep_alive"];
  const defaults = {
    max: 10,
    ssl: false,
    idle_timeout: null,
    connect_timeout: 30,
    max_lifetime,
    max_pipeline: 100,
    backoff,
    keep_alive: 60,
    prepare: true,
    debug: false,
    fetch_types: true,
    publications: "alltables",
    target_session_attrs: null
  };
  return {
    host: Array.isArray(host) ? host : host.split(",").map((x) => x.split(":")[0]),
    port: Array.isArray(port) ? port : host.split(",").map((x) => parseInt(x.split(":")[1] || port)),
    path: o.path || host.indexOf("/") > -1 && host + "/.s.PGSQL." + port,
    database: o.database || o.db || (url.pathname || "").slice(1) || env.PGDATABASE || user,
    user,
    pass: o.pass || o.password || url.password || env.PGPASSWORD || "",
    ...Object.entries(defaults).reduce(
      (acc, [k, d]) => {
        const value = k in o ? o[k] : k in query ? query[k] === "disable" || query[k] === "false" ? false : query[k] : env["PG" + k.toUpperCase()] || d;
        acc[k] = typeof value === "string" && ints.includes(k) ? +value : value;
        return acc;
      },
      {}
    ),
    connection: {
      application_name: "postgres.js",
      ...o.connection,
      ...Object.entries(query).reduce((acc, [k, v2]) => (k in defaults || (acc[k] = v2), acc), {})
    },
    types: o.types || {},
    target_session_attrs: tsa(o, url, env),
    onnotice: o.onnotice,
    onnotify: o.onnotify,
    onclose: o.onclose,
    onparameter: o.onparameter,
    socket: o.socket,
    transform: parseTransform(o.transform || { undefined: void 0 }),
    parameters: {},
    shared: { retries: 0, typeArrayMap: {} },
    ...mergeUserTypes(o.types)
  };
}
function tsa(o, url, env) {
  const x = o.target_session_attrs || url.searchParams.get("target_session_attrs") || env.PGTARGETSESSIONATTRS;
  if (!x || ["read-write", "read-only", "primary", "standby", "prefer-standby"].includes(x))
    return x;
  throw new Error("target_session_attrs " + x + " is not supported");
}
function backoff(retries) {
  return (0.5 + Math.random() / 2) * Math.min(3 ** retries / 100, 20);
}
function max_lifetime() {
  return 60 * (30 + Math.random() * 30);
}
function parseTransform(x) {
  return {
    undefined: x.undefined,
    column: {
      from: typeof x.column === "function" ? x.column : x.column && x.column.from,
      to: x.column && x.column.to
    },
    value: {
      from: typeof x.value === "function" ? x.value : x.value && x.value.from,
      to: x.value && x.value.to
    },
    row: {
      from: typeof x.row === "function" ? x.row : x.row && x.row.from,
      to: x.row && x.row.to
    }
  };
}
function parseUrl(url) {
  if (!url || typeof url !== "string")
    return { url: { searchParams: /* @__PURE__ */ new Map() } };
  let host = url;
  host = host.slice(host.indexOf("://") + 3).split(/[?/]/)[0];
  host = decodeURIComponent(host.slice(host.indexOf("@") + 1));
  const urlObj = new URL(url.replace(host, host.split(",")[0]));
  return {
    url: {
      username: decodeURIComponent(urlObj.username),
      password: decodeURIComponent(urlObj.password),
      host: urlObj.host,
      hostname: urlObj.hostname,
      port: urlObj.port,
      pathname: urlObj.pathname,
      searchParams: urlObj.searchParams
    },
    multihost: host.indexOf(",") > -1 && host
  };
}
function osUsername() {
  try {
    return os.userInfo().username;
  } catch (_) {
    return process.env.USERNAME || process.env.USER || process.env.LOGNAME;
  }
}

// src/db.js
function createDb(connectionString) {
  const sql = src_default(connectionString, {
    max: 5,
    prepare: false,
    // compatible avec les pools en mode "transaction"
    fetch_types: false,
    // evite une requete supplementaire a chaque connexion
    idle_timeout: 10,
    connect_timeout: 10
  });
  const wrap = (s) => ({ query: (text, params = []) => s.unsafe(text, params) });
  return {
    query: (text, params = []) => sql.unsafe(text, params),
    tx: (fn) => sql.begin((tx) => fn(wrap(tx))),
    end: () => sql.end({ timeout: 5 })
  };
}

// src/netlify-entry.mjs
var ENV_KEYS = [
  "DATABASE_URL",
  "SUPABASE_URL",
  "SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_JWT_SECRET",
  "PUBLIC_URL",
  "ALLOWED_ORIGINS",
  "COOKIE_SECURE",
  "WHATSAPP_NUMBER",
  "WAVE_MERCHANT_LINK",
  "SUPPORT_EMAIL",
  "WAVE_API_KEY",
  "WAVE_WEBHOOK_SECRET",
  "WAVE_API_BASE",
  "RATE_LIMIT_DISABLED"
];
function readEnv() {
  const env = {};
  for (const k of ENV_KEYS) if (process.env[k] !== void 0) env[k] = process.env[k];
  const extra = process.env.SUPABASE_DATABASE_URL;
  if (extra && !env.SUPABASE_URL && /^https:\/\//.test(extra)) env.SUPABASE_URL = extra;
  if (extra && !env.DATABASE_URL && /^postgres(ql)?:\/\//.test(extra)) env.DATABASE_URL = extra;
  if (!env.PUBLIC_URL && process.env.URL) env.PUBLIC_URL = process.env.URL;
  return env;
}
var app = createApp({
  getDb: (env) => {
    if (!env.DATABASE_URL) throw new HttpError(503, "Base de donn\xE9es non configur\xE9e : ajoutez DATABASE_URL dans les variables d\u2019environnement Netlify.", "NOT_CONFIGURED");
    return createDb(env.DATABASE_URL);
  },
  getAuth: (env) => createSupabase(env)
});
var netlify_entry_default = async (request) => app.fetch(request, readEnv());
export {
  netlify_entry_default as default
};
export const config = { path: "/api/*" };
