import { describe, expect, it } from "vitest";
import {
  describeAuthError,
  HOME_PATH,
  isInvitationRefusal,
  isOwnerEmail,
  isPublicPath,
  normalizeCode,
  safeNextPath,
} from "@/lib/auth/rules";
import { isCurrentSection, OFFICE_NAV, READY_NAV } from "@/lib/navigation";

describe("isOwnerEmail", () => {
  it("matches the owner regardless of case and surrounding space", () => {
    expect(isOwnerEmail("  Owner@Example.TEST ", "owner@example.test")).toBe(true);
  });

  it("rejects anyone else, and fails closed when the owner isn't configured", () => {
    expect(isOwnerEmail("other@example.test", "owner@example.test")).toBe(false);
    expect(isOwnerEmail("owner@example.test", "")).toBe(false);
    expect(isOwnerEmail("owner@example.test", undefined)).toBe(false);
    expect(isOwnerEmail(undefined, "owner@example.test")).toBe(false);
  });

  it("doesn't treat a lookalike as the owner", () => {
    expect(isOwnerEmail("owner@example.test.evil.io", "owner@example.test")).toBe(false);
    expect(isOwnerEmail("xowner@example.test", "owner@example.test")).toBe(false);
  });
});

describe("safeNextPath", () => {
  it("keeps same-site paths, including query strings", () => {
    expect(safeNextPath("/office")).toBe("/office");
    expect(safeNextPath("/whiteboard?run=a19c")).toBe("/whiteboard?run=a19c");
  });

  it.each([
    ["missing", undefined],
    ["empty", ""],
    ["absolute URL", "https://evil.example/office"],
    ["protocol-relative", "//evil.example"],
    ["backslash trick", "/\\evil.example"],
    ["javascript scheme", "javascript:alert(1)"],
    ["control characters", "/office\n"],
    ["loop back to sign-in", "/sign-in?next=/office"],
  ])("falls back home for %s", (_label, value) => {
    expect(safeNextPath(value)).toBe(HOME_PATH);
  });
});

describe("isPublicPath", () => {
  it("only sign-in and the internal system pages are public", () => {
    expect(isPublicPath("/sign-in")).toBe(true);
    expect(isPublicPath("/system")).toBe(true);
    expect(isPublicPath("/system/shell")).toBe(true);
    expect(isPublicPath("/")).toBe(false);
    expect(isPublicPath("/office")).toBe(false);
    expect(isPublicPath("/sign-in-elsewhere")).toBe(false);
    expect(isPublicPath("/systematic")).toBe(false);
  });
});

describe("normalizeCode", () => {
  it("accepts 6–10 digits, forgiving spaces and dashes from copy-paste", () => {
    expect(normalizeCode("1234 5678")).toBe("12345678");
    expect(normalizeCode("123456")).toBe("123456");
    expect(normalizeCode(" 123 456 ")).toBe("123456");
    expect(normalizeCode("123-456")).toBe("123456");
  });

  it("rejects anything else", () => {
    expect(normalizeCode("12345")).toBeNull();
    expect(normalizeCode("12345678901")).toBeNull();
    expect(normalizeCode("12a456")).toBeNull();
  });
});

describe("describeAuthError", () => {
  it("turns provider errors into plain language without echoing provider text", () => {
    const leaked = "AuthApiError: internal detail 0xdeadbeef";
    const cases = [
      { code: "otp_expired", expect: /wrong or has expired/ },
      { code: "over_email_send_rate_limit", expect: /Too many attempts/ },
      { status: 429, expect: /Too many attempts/ },
      { code: "signup_disabled", expect: /Ask the owner for an invitation/ },
      { name: "AuthRetryableFetchError", expect: /Can't reach/ },
      { code: "something_new", expect: /isn't available right now/ },
    ];
    expect(describeAuthError({ status: 500, message: "Error sending magic link email" })).toMatch(/couldn't be sent/);
    for (const c of cases) {
      const message = describeAuthError({ ...c, message: leaked });
      expect(message).toMatch(c.expect);
      expect(message).not.toContain("0xdeadbeef");
    }
  });
});

describe("isInvitationRefusal", () => {
  it("recognises the database's sign-up guard, and nothing else", () => {
    expect(isInvitationRefusal({ status: 403, message: "Sign-ups are by invitation only." })).toBe(true);
    expect(isInvitationRefusal({ status: 403, message: "Forbidden" })).toBe(false);
    expect(isInvitationRefusal({ status: 500, message: "Sign-ups are by invitation only." })).toBe(false);
  });
});

describe("navigation", () => {
  it("exposes only working destinations", () => {
    expect(READY_NAV.every((item) => item.ready)).toBe(true);
    expect(READY_NAV.map((i) => i.href)).toEqual(expect.arrayContaining(["/office", "/crew"]));
    expect(OFFICE_NAV.length).toBeGreaterThanOrEqual(READY_NAV.length);
  });

  it("marks nested routes as inside their section", () => {
    expect(isCurrentSection("/advance/7f3a", "/advance")).toBe(true);
    expect(isCurrentSection("/advanced", "/advance")).toBe(false);
  });
});
