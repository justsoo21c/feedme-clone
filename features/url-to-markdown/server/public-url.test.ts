import { describe, expect, test, vi } from "vitest";

import {
  assertPublicHost,
  isPrivateAddress,
  parseHttpUrl,
  UnsafeUrlError,
} from "./public-url";

describe("parseHttpUrl", () => {
  test("http/https 주소만 통과시킨다", () => {
    expect(parseHttpUrl("https://example.com/a?b=1").hostname).toBe("example.com");
    expect(parseHttpUrl("  http://example.com ").protocol).toBe("http:");
  });

  test.each(["example.com", "ftp://example.com", "file:///etc/passwd", "", "http://"])(
    "형식이 올바르지 않은 입력은 거부한다: %s",
    (input) => {
      expect(() => parseHttpUrl(input)).toThrow(UnsafeUrlError);
    },
  );
});

describe("isPrivateAddress", () => {
  test.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.0.10",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "::1",
    "::",
    "fe80::1",
    "fd12:3456::1",
    "::ffff:127.0.0.1",
    "::ffff:7f00:1",
  ])("내부 주소로 본다: %s", (ip) => {
    expect(isPrivateAddress(ip)).toBe(true);
  });

  test.each(["93.184.216.34", "8.8.8.8", "172.32.0.1", "2606:4700:4700::1111"])(
    "공개 주소로 본다: %s",
    (ip) => {
      expect(isPrivateAddress(ip)).toBe(false);
    },
  );
});

describe("assertPublicHost", () => {
  test("IP 리터럴이 내부 주소면 거부한다", async () => {
    await expect(assertPublicHost("127.0.0.1")).rejects.toThrow(UnsafeUrlError);
    await expect(assertPublicHost("[::1]")).rejects.toThrow(UnsafeUrlError);
  });

  test("localhost는 DNS 조회 없이 거부한다", async () => {
    const lookup = vi.fn();
    await expect(assertPublicHost("localhost", lookup)).rejects.toThrow(UnsafeUrlError);
    await expect(assertPublicHost("app.localhost", lookup)).rejects.toThrow(UnsafeUrlError);
    expect(lookup).not.toHaveBeenCalled();
  });

  test("해석된 주소 중 하나라도 내부 주소면 거부한다", async () => {
    const lookup = vi.fn().mockResolvedValue([
      { address: "93.184.216.34", family: 4 },
      { address: "10.0.0.5", family: 4 },
    ]);
    await expect(assertPublicHost("rebind.example", lookup)).rejects.toThrow(UnsafeUrlError);
  });

  test("모두 공개 주소면 통과한다", async () => {
    const lookup = vi.fn().mockResolvedValue([{ address: "93.184.216.34", family: 4 }]);
    await expect(assertPublicHost("example.com", lookup)).resolves.toBeUndefined();
  });
});
