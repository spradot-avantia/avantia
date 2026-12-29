import type { Metadata } from "next";
import { FormPostulacion } from "../../../components/creador/auth/FormPostulacion";
import { normalizarOrigen } from "../../../lib/postulacion/validacion";

export const metadata: Metadata = {
  title: "Postula al programa fundador | Avantia",
  description: "Postula gratis al programa fundador de Avantia: tu academia online con tu marca, sin tarjeta.",
};

// Postulación pública, sin iniciar sesión (ADR 014), con las preguntas del filtro del programa
// fundador. ?c= trae el código del mensaje de prospección (A-M2, B-M3…); sin él, "directo".
export default async function PostularPage(props: { searchParams: Promise<{ c?: string | string[] }> }) {
  const { c } = await props.searchParams;
  return <FormPostulacion origen={normalizarOrigen(Array.isArray(c) ? c[0] : c)} />;
}
