import { describe, expect, it } from "vitest";
import { cronAutorizado as autorizado } from "./cronAuth";

describe("autorizado (cron del resumen diario)", () => {
  it("exige el secreto exacto", () => {
    expect(autorizado("Bearer s3cr3t", "s3cr3t")).toBe(true);
    expect(autorizado("Bearer otro", "s3cr3t")).toBe(false);
    expect(autorizado("s3cr3t", "s3cr3t")).toBe(false);
    expect(autorizado(null, "s3cr3t")).toBe(false);
  });
  it("sin CRON_SECRET configurado no deja entrar a nadie", () => {
    expect(autorizado("Bearer ", undefined)).toBe(false);
    expect(autorizado("Bearer undefined", undefined)).toBe(false);
  });
});
