export type UrlParam = { key: string; value: string };

export type ParsedUrl = {
  href: string;
  origin: string | null;
  /** Protocolo que agregamos porque la entrada no lo traía, o null. */
  assumedProtocol: string | null;
  protocol: string;
  username: string;
  password: string;
  hostname: string;
  port: string;
  /** Puerto implícito del protocolo cuando la URL no trae uno. */
  defaultPort: string | null;
  pathname: string;
  segments: string[];
  search: string;
  params: UrlParam[];
  hash: string;
  hashParams: UrlParam[];
};

export type ParseResult = { ok: true; url: ParsedUrl } | { ok: false; error: string };

const DEFAULT_PORTS: Record<string, string> = {
  "http:": "80",
  "https:": "443",
  "ws:": "80",
  "wss:": "443",
  "ftp:": "21",
};

const LOCAL_HOST = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(?=[:/?#]|$)/i;
const HOST_WITH_PORT = /^[^\s/?#:@]+:\d+(?=[/?#]|$)/;
const OPAQUE_WITH_NUMBER = /^(tel|sms|fax):/i;
const HAS_SCHEME = /^[a-z][a-z\d+.-]*:/i;

/** decodeURIComponent que no rompe con secuencias % inválidas. */
export const safeDecode = (text: string) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

const toParams = (query: string): UrlParam[] =>
  Array.from(new URLSearchParams(query), ([key, value]) => ({ key, value }));

/** Parámetros dentro del hash: `#access_token=…&state=…` o `#/ruta?tab=1`. */
const parseHashParams = (hash: string): UrlParam[] => {
  const content = hash.replace(/^#/, "");
  const queryStart = content.indexOf("?");
  if (queryStart !== -1) return toParams(content.slice(queryStart + 1));
  if (content.includes("=") && !/^[/!]/.test(content)) return toParams(content);
  return [];
};

const resolveProtocol = (text: string): { text: string; assumed: string | null } => {
  if (text.startsWith("//")) return { text: `https:${text}`, assumed: "https" };
  const hostWithPort = HOST_WITH_PORT.test(text) && !OPAQUE_WITH_NUMBER.test(text);
  if (HAS_SCHEME.test(text) && !hostWithPort) return { text, assumed: null };
  const assumed = LOCAL_HOST.test(text) ? "http" : "https";
  return { text: `${assumed}://${text}`, assumed };
};

export const parseUrl = (input: string): ParseResult => {
  const trimmed = input.trim();
  if (/^(\/(?!\/)|[?#])/.test(trimmed)) {
    return { ok: false, error: "Falta el dominio. Pegá la URL completa." };
  }

  const { text, assumed } = resolveProtocol(trimmed);
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return { ok: false, error: "No es una URL válida. Revisá el dominio y el puerto." };
  }

  // Sin protocolo, una palabra suelta ("hola") parsearía como dominio
  if (assumed && !url.port && !/[.[]/.test(url.hostname) && !LOCAL_HOST.test(url.hostname)) {
    return { ok: false, error: "No parece una URL. Probá con algo como patioapps.com/notas." };
  }

  return {
    ok: true,
    url: {
      href: url.href,
      origin: url.origin === "null" ? null : url.origin,
      assumedProtocol: assumed,
      protocol: url.protocol,
      username: safeDecode(url.username),
      password: safeDecode(url.password),
      hostname: url.hostname,
      port: url.port,
      defaultPort: url.port ? null : (DEFAULT_PORTS[url.protocol] ?? null),
      pathname: url.pathname,
      // Las URLs sin host (mailto:, tel:) no tienen segmentos
      segments: url.pathname.startsWith("/") ? url.pathname.split("/").filter(Boolean).map(safeDecode) : [],
      search: url.search,
      params: toParams(url.search),
      hash: url.hash,
      hashParams: parseHashParams(url.hash),
    },
  };
};

/** Objeto plano; las claves repetidas se agrupan en un array. */
export const paramsToObject = (params: UrlParam[]): Record<string, string | string[]> => {
  const grouped = new Map<string, string[]>();
  for (const { key, value } of params) grouped.set(key, [...(grouped.get(key) ?? []), value]);
  return Object.fromEntries(Array.from(grouped, ([key, values]) => [key, values.length > 1 ? values : values[0]]));
};

export const urlToJson = (url: ParsedUrl) =>
  JSON.stringify(
    {
      href: url.href,
      origin: url.origin,
      protocol: url.protocol,
      username: url.username,
      password: url.password,
      hostname: url.hostname,
      port: url.port,
      pathname: url.pathname,
      segments: url.segments,
      search: url.search,
      params: paramsToObject(url.params),
      hash: url.hash,
      hashParams: paramsToObject(url.hashParams),
    },
    null,
    2,
  );
