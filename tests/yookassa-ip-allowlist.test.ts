import { describe, expect, it } from "vitest";
import { isYookassaSourceIp } from "@/lib/yookassa-ip-allowlist";

describe("isYookassaSourceIp", () => {
  it("accepts the start and end of a /27 range", () => {
    expect(isYookassaSourceIp("185.71.76.1")).toBe(true);
    expect(isYookassaSourceIp("185.71.76.31")).toBe(true);
  });

  it("rejects one address past a range boundary", () => {
    expect(isYookassaSourceIp("185.71.76.32")).toBe(false);
  });

  it("accepts an exact-IP allowlist entry", () => {
    expect(isYookassaSourceIp("77.75.156.11")).toBe(true);
  });

  it("accepts an address inside a /25 range", () => {
    expect(isYookassaSourceIp("77.75.154.200")).toBe(true);
  });

  it("rejects an unrelated public IPv4 address", () => {
    expect(isYookassaSourceIp("8.8.8.8")).toBe(false);
  });

  it("accepts an IPv6 address in the published /32", () => {
    expect(isYookassaSourceIp("2a02:5180:1234::1")).toBe(true);
  });

  it("rejects an unrelated IPv6 address", () => {
    expect(isYookassaSourceIp("2001:4860:4860::8888")).toBe(false);
  });
});
