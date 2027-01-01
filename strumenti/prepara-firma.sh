#!/usr/bin/env bash
# Dal secret JARVIS_FIRMA al portachiavi che Gradle sa usare, dentro un
# workflow. Non stampa mai niente di quello che legge.
set -euo pipefail

riga=$(printf '%s' "${JARVIS_FIRMA:-}" | tr -d '[:space:]')
if [ -z "$riga" ]; then
  echo "::error::Manca il secret JARVIS_FIRMA: senza, l'APK non si installerebbe sopra quello di prima."
  exit 1
fi

IFS=: read -r sigla parola controllo portachiavi <<< "$riga"
destinazione="${RUNNER_TEMP:?}/jarvis.p12"
umask 077
if [ "$sigla" != jarvis1 ] || ! printf '%s' "$portachiavi" | base64 -d > "$destinazione" 2>/dev/null \
  || [ "$(sha256sum "$destinazione" | cut -c1-16)" != "$controllo" ]; then
  rm -f "$destinazione"
  echo "::error::Il secret JARVIS_FIRMA è stato copiato a metà o modificato: va incollato di nuovo, tutto intero."
  exit 1
fi

echo "::add-mask::$parola"
{
  echo "JARVIS_FIRMA_FILE=$destinazione"
  echo "JARVIS_FIRMA_PASSWORD=$parola"
} >> "$GITHUB_ENV"
echo "Firma pronta."
