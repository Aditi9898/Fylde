import { describe, expect, it } from "vitest";
import { nextDispatchDate } from "../src/lib/dispatch";

const XMAS = [
  "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27", "2026-12-28",
  "2026-12-31", "2027-01-01", "2027-01-02",
];

describe("nextDispatchDate (Part 2)", () => {
  it("same day when approved on a weekday morning (winter, GMT)", () => {
    expect(nextDispatchDate(new Date("2027-01-11T09:00:00Z"))).toBe("2027-01-11");
  });
  it("next day when approved in the afternoon", () => {
    expect(nextDispatchDate(new Date("2027-01-11T12:30:00Z"))).toBe("2027-01-12");
  });
  it("Friday afternoon goes out on Monday", () => {
    expect(nextDispatchDate(new Date("2027-01-15T13:00:00Z"))).toBe("2027-01-18");
  });
  it("weekend approvals go out on Monday", () => {
    expect(nextDispatchDate(new Date("2027-01-16T09:00:00Z"))).toBe("2027-01-18");
  });
  it("skips closure dates", () => {
    expect(nextDispatchDate(new Date("2026-12-22T13:00:00Z"), XMAS)).toBe("2026-12-29");
  });
  it("cuts off at exactly 12:00 in winter", () => {
    expect(nextDispatchDate(new Date("2027-01-11T11:59:59.999Z"))).toBe("2027-01-11");
  });
  it("treats 12:00:00 GMT as too late", () => {
    expect(nextDispatchDate(new Date("2027-01-11T12:00:00Z"))).toBe("2027-01-12");
  });
  it("goes same day at 11:59 BST", () => {
    expect(nextDispatchDate(new Date("2027-06-14T10:59:59.999Z"))).toBe("2027-06-14");
  });
  it("treats 12:00 BST (11:00 UTC) as too late", () => {
    expect(nextDispatchDate(new Date("2027-06-14T11:00:00Z"))).toBe("2027-06-15");
  });
  it("uses the UK date when it is already tomorrow there", () => {
    expect(nextDispatchDate(new Date("2027-06-17T23:30:00Z"))).toBe("2027-06-18");
  });
  it("applies BST straight after the spring clock change", () => {
    expect(nextDispatchDate(new Date("2027-03-29T11:00:00Z"))).toBe("2027-03-30");
  });
  it("applies GMT straight after the autumn clock change", () => {
    expect(nextDispatchDate(new Date("2027-11-01T11:30:00Z"))).toBe("2027-11-01");
  });
  it("moves on when approved on the morning of a closed day", () => {
    expect(nextDispatchDate(new Date("2027-01-11T09:00:00Z"), ["2027-01-11"])).toBe("2027-01-12");
  });
  it("skips a closed Monday after a weekend", () => {
    expect(nextDispatchDate(new Date("2027-01-15T13:00:00Z"), ["2027-01-18"])).toBe("2027-01-19");
  });
  it("rolls over into the new year", () => {
    expect(nextDispatchDate(new Date("2027-12-31T13:00:00Z"), ["2028-01-03"])).toBe("2028-01-04");
  });
});