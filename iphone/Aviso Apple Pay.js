// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-gray; icon-glyph: credit-card;

// Aviso Apple Pay · P&G mensual (Family Office GG)
// Lo corre sola la automatización «Pago Apple Pay» de Atajos (acción «Run Script», Texts = Dictionary) al pagar con Wallet.
// Solo manda la notificación «Anotar $X · Comercio»; al tocarla se abre «Anotar gasto» con la hoja ya llena.
// Es pequeño a propósito: no abre la app ni habla con el bot, así termina al instante aunque el iPhone esté bloqueado.
// No guarda ni usa ninguna llave.

function leerImporte(v) {
  if (typeof v === "number") return { monto: v, moneda: null };
  let t = String(v || "");
  const moneda = /AED|د\.إ/i.test(t) ? "AED" : /US\$|USD/i.test(t) ? "USD" : /COP|\$/.test(t) ? "COP" : null;
  t = t.replace(/[^0-9.,]/g, "");
  const ip = t.lastIndexOf("."), ic = t.lastIndexOf(",");
  let n;
  if (ip >= 0 && ic >= 0) {                       // los dos: el último es el decimal
    const dec = ip > ic ? "." : ",", mil = dec === "." ? "," : ".";
    n = Number(t.split(mil).join("").replace(dec, "."));
  } else if (ip >= 0 || ic >= 0) {                // uno solo: con 3 cifras después (o varios) es de miles
    const partes = t.split(ip >= 0 ? "." : ",");
    n = (partes.length > 2 || partes[partes.length - 1].length === 3) ? Number(partes.join("")) : Number(partes.join("."));
  } else n = Number(t);
  return { monto: isFinite(n) ? n : 0, moneda };
}

function entrada() {
  let p = null;
  if (typeof args !== "undefined") {
    if (args.shortcutParameter != null) p = args.shortcutParameter;
    else if (args.plainTexts && args.plainTexts.length) p = String(args.plainTexts[0]);
  }
  if (typeof p === "string") { try { p = JSON.parse(p); } catch (e) { p = null; } }
  if (!p || typeof p !== "object") return null;
  const imp = leerImporte(p.monto ?? p.amount);
  const moneda = String(p.moneda || imp.moneda || "").toUpperCase() || null;
  return imp.monto > 0 ? { monto: imp.monto, moneda, comercio: String(p.comercio || p.merchant || ""), tarjeta: String(p.tarjeta || p.card || "") } : null;
}

async function main() {
  const ent = entrada();
  // Mismo identificador que el aviso del SMS del banco (pago-<valor>): una compra = un aviso.
  // Si el SMS ya avisó esta compra (trae la tarjeta exacta del bot), no se repite.
  const ID = ent ? "pago-" + Math.round(ent.monto) : null;
  if (ID) {
    let ya = false;
    try { ya = (await Notification.allDelivered()).some(x => x.identifier === ID); } catch (e) { ya = false; }
    if (ya) { Script.setShortcutOutput("ya avisada por el SMS"); return; }
  }
  const n = new Notification();
  if (ID) n.identifier = ID;
  const valor = ent ? (ent.moneda && ent.moneda !== "COP" ? ent.moneda + " " : "$") + Math.round(ent.monto).toLocaleString("de-DE") : "";
  n.title = ent ? "Anotar " + valor + (ent.comercio ? " · " + ent.comercio : "") : "Anotar gasto";
  n.body = "Toca aquí para abrir la hoja y anotarlo.";
  n.openURL = "scriptable:///run/" + encodeURIComponent("Anotar gasto") + "?app=1" + (ent ? "&d=" + encodeURIComponent(JSON.stringify(ent)) : "");
  await n.schedule();
  Script.setShortcutOutput(ent ? "aviso " + valor : "aviso sin datos");
}

await main();
Script.complete();
