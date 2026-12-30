import { NextResponse } from "next/server";
import { cronAutorizado } from "../../../../lib/notificaciones/cronAuth";
import { enviarResumenesDiarios } from "../../../../lib/notificaciones/resumenDiario";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Resumen diario al creador (ADR 049). Lo llama el cron de Vercel (vercel.json, solo en
 * Production); en dev se llama a mano con el mismo encabezado. `?simular=1` arma el resumen
 * sin enviar ni registrar nada y devuelve solo el asunto (sin datos de estudiantes).
 */
export async function GET(req: Request) {
  if (!cronAutorizado(req.headers.get("authorization"), process.env.CRON_SECRET)) {
    return NextResponse.json({ error: "no autorizado" }, { status: 401 });
  }
  const simular = new URL(req.url).searchParams.get("simular") === "1";
  try {
    return NextResponse.json({ resultados: await enviarResumenesDiarios({ simular }) });
  } catch (e) {
    console.error("[cron resumen]", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "no se pudo armar el resumen" }, { status: 500 });
  }
}
