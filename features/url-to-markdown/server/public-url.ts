import { lookup as dnsLookup } from "node:dns/promises";
import { isIP } from "node:net";

export class UnsafeUrlError extends Error {}
export class HostNotFoundError extends Error {}

type Lookup = (hostname: string) => Promise<{ address: string; family: number }[]>;

export function parseHttpUrl(input: string): URL {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new UnsafeUrlError("올바른 URL이 아닙니다.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new UnsafeUrlError("http 또는 https 주소만 사용할 수 있습니다.");
  }
  return url;
}

function isPrivateIPv4(ip: string): boolean {
  const [a, b, c] = ip.split(".").map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0 && c === 0) ||
    (a === 198 && (b === 18 || b === 19))
  );
}

function isPrivateIPv6(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower === "::" || lower === "::1") return true;

  // IPv4-mapped 주소(::ffff:a.b.c.d 또는 ::ffff:7f00:1)는 IPv4 규칙으로 다시 본다.
  const mapped = lower.match(/^::ffff:(.+)$/);
  if (mapped) {
    const rest = mapped[1];
    if (rest.includes(".")) return isPrivateIPv4(rest);
    const [hi, lo] = rest.split(":").map((h) => parseInt(h, 16));
    return isPrivateIPv4(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
  }

  const first = parseInt(lower.split(":")[0] || "0", 16);
  return (
    (first & 0xfe00) === 0xfc00 || // fc00::/7
    (first & 0xffc0) === 0xfe80 || // fe80::/10
    (first & 0xff00) === 0xff00 // ff00::/8
  );
}

export function isPrivateAddress(ip: string): boolean {
  return isIP(ip) === 6 ? isPrivateIPv6(ip) : isPrivateIPv4(ip);
}

export async function assertPublicHost(
  hostname: string,
  lookup: Lookup = (h) => dnsLookup(h, { all: true }),
): Promise<void> {
  const host = hostname.replace(/^\[|\]$/g, "");
  const blocked = new UnsafeUrlError("내부 네트워크 주소는 사용할 수 없습니다.");

  if (host === "localhost" || host.endsWith(".localhost")) throw blocked;

  if (isIP(host)) {
    if (isPrivateAddress(host)) throw blocked;
    return;
  }

  let addresses: { address: string }[];
  try {
    addresses = await lookup(host);
  } catch {
    throw new HostNotFoundError("호스트를 찾을 수 없습니다.");
  }
  if (addresses.length === 0 || addresses.some((a) => isPrivateAddress(a.address))) {
    throw blocked;
  }
}
