// Published YooKassa webhook source ranges:
// https://yookassa.ru/developers/using-api/interaction-format#ip
const IPV4_CIDR_RANGES = ["185.71.76.0/27", "185.71.77.0/27", "77.75.153.0/25", "77.75.154.128/25"];
const IPV4_EXACT = ["77.75.156.11", "77.75.156.35"];
const IPV6_PREFIX = "2a02:5180:"; // 2a02:5180::/32

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((p) => Number.isNaN(p) || p < 0 || p > 255)) return null;
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

function inCidr(ip: string, cidr: string): boolean {
  const [range, bitsStr] = cidr.split("/");
  const bits = Number(bitsStr);
  const ipInt = ipv4ToInt(ip);
  const rangeInt = ipv4ToInt(range);
  if (ipInt === null || rangeInt === null) return false;
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return (ipInt & mask) === (rangeInt & mask);
}

/**
 * Defense-in-depth only, not the security boundary — this header is
 * client-suppliable (X-Forwarded-For) unless the reverse proxy is trusted to
 * overwrite it. The actual trust decision happens by re-fetching the payment
 * from YooKassa's API (see lib/yookassa.ts) before crediting anything.
 */
export function isYookassaSourceIp(ip: string): boolean {
  if (ip.includes(":")) return ip.toLowerCase().startsWith(IPV6_PREFIX);
  if (IPV4_EXACT.includes(ip)) return true;
  return IPV4_CIDR_RANGES.some((cidr) => inCidr(ip, cidr));
}
