#!/usr/bin/env bash
# Crea la firma dell'app e la scrive, in una riga sola, nel file indicato.
#
# La firma è quello che dice ad Android "questa è la stessa app di prima":
# senza, un aggiornamento non si installa. Se ne crea una sola nella vita
# dell'app. La riga va nel secret JARVIS_FIRMA e da nessun'altra parte.
#
# Dentro ci sono, separati da due punti: una sigla, la password, un controllo
# per accorgersi di una copia a metà, e il portachiavi.
set -euo pipefail

uscita="${1:?serve il file dove scriverla}"
umask 077
cartella=$(mktemp -d)
trap 'rm -rf "$cartella"' EXIT

PAROLA=$(openssl rand -hex 24)
export PAROLA
keytool -genkeypair -alias jarvis -keystore "$cartella/f.p12" -storetype PKCS12 \
  -keyalg EC -groupname secp256r1 -sigalg SHA256withECDSA -validity 36500 \
  -dname "CN=J.A.R.V.I.S. Mobile, O=lorisz017" \
  -storepass:env PAROLA -keypass:env PAROLA 2>/dev/null

controllo=$(sha256sum "$cartella/f.p12" | cut -c1-16)
printf 'jarvis1:%s:%s:%s\n' "$PAROLA" "$controllo" "$(base64 -w0 "$cartella/f.p12")" > "$uscita"

# L'impronta invece è pubblica: sta dentro ogni APK, e serve a riconoscerlo.
echo "Impronta della firma: $(keytool -list -v -alias jarvis -keystore "$cartella/f.p12" \
  -storepass:env PAROLA 2>/dev/null | sed -n 's/.*SHA256: //p' | tr -d ':' | tr 'A-F' 'a-f')"
