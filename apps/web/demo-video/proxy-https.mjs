// Proxy HTTPS local para el video demo (B-48): sirve el sitio de la academia en su dominio propio
// (p. ej. https://finanzasclaras.cl) reenviando a `next start` en localhost. Conserva el Host para
// que el middleware resuelva la academia por custom_domain, y marca x-forwarded-proto=https para
// que las cookies Secure y las URLs absolutas (retorno de Mercado Pago) usen https.
//
// Certificado autofirmado (fuera del repo; hoy en %USERPROFILE%\.avantia-demo-tls):
//   openssl req -x509 -newkey rsa:2048 -nodes -days 30 -subj "/CN=finanzasclaras.cl" \
//     -addext "subjectAltName=DNS:finanzasclaras.cl" -keyout key.pem -out cert.pem
// Confianza (usuario actual, sin admin):  Import-Certificate -FilePath cert.pem -CertStoreLocation Cert:\CurrentUser\Root
// Quitarla al terminar:  Get-ChildItem Cert:\CurrentUser\Root | ? Subject -like "*finanzasclaras.cl*" | Remove-Item
// Uso: node demo-video/proxy-https.mjs <cert.pem> <key.pem> [puerto=8443] [destino=3000]
import { readFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";

const [cert, key, puerto = "8443", destino = "3000"] = process.argv.slice(2);
if (!cert || !key) {
  console.error("Uso: node demo-video/proxy-https.mjs <cert.pem> <key.pem> [puerto] [destino]");
  process.exit(1);
}

https
  .createServer({ cert: readFileSync(cert), key: readFileSync(key) }, (req, res) => {
    const salida = http.request(
      {
        host: "127.0.0.1",
        port: Number(destino),
        method: req.method,
        path: req.url,
        headers: { ...req.headers, "x-forwarded-proto": "https", "x-forwarded-host": req.headers.host ?? "" },
      },
      (r) => {
        res.writeHead(r.statusCode ?? 502, r.headers);
        r.pipe(res);
      },
    );
    salida.on("error", () => {
      if (!res.headersSent) res.writeHead(502);
      res.end("Sin respuesta de next start");
    });
    req.pipe(salida);
  })
  .listen(Number(puerto), "127.0.0.1", () => console.log(`proxy https listo en 127.0.0.1:${puerto} → 127.0.0.1:${destino}`));
