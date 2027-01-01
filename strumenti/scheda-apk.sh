#!/usr/bin/env bash
# La carta d'identità di un APK: nome, versione, firma, permessi, e quante
# chiavi ci sono dentro — il numero, mai il valore.
#
#   scheda-apk.sh file.apk [--pubblico] [--firma-ufficiale]
#
# --pubblico          si ferma se dentro c'è anche una sola chiave
# --firma-ufficiale   si ferma se la firma non è quella scritta in
#                     impronta-firma.txt: non aggiornerebbe l'app installata
set -euo pipefail

apk="${1:?serve un APK}"
richieste=" ${*:2} "
strumenti=$(ls -d "${ANDROID_HOME:?}"/build-tools/* | sort -V | tail -1)
qui=$(cd "$(dirname "$0")" && pwd)

"$strumenti/aapt2" dump badging "$apk" | grep -E "^package|^application-label:|^sdkVersion|^targetSdk|^native-code" || true
echo "peso: $(du -h "$apk" | cut -f1)"
echo "permessi:"
"$strumenti/aapt2" dump permissions "$apk" | sed -n "s/^uses-permission: name='\([^']*\)'.*/  \1/p" | sort -u
echo "backup di Android: $("$strumenti/aapt2" dump xmltree "$apk" --file AndroidManifest.xml | sed -n '/allowBackup/{s/.*=//p;q}')"

impronta=$("$strumenti/apksigner" verify --print-certs "$apk" | sed -n 's/^.*certificate SHA-256 digest: //p' | head -1)
echo "firma: $impronta"

dentro=$(mktemp -d)
trap 'rm -rf "$dentro"' EXIT
unzip -qo "$apk" -d "$dentro"
# -h: la stessa chiave in due file conta una volta. E grep che non trova niente
# esce con un errore: qui è proprio il caso buono, e non deve fermare tutto.
chiavi=$( (grep -rahoE 'AIza[0-9A-Za-z_-]{35}|gsk_[0-9A-Za-z]{40,}|gh[pousr]_[0-9A-Za-z]{30,}|github_pat_[0-9A-Za-z_]{40,}' "$dentro" || true) | sort -u | wc -l)
echo "chiavi dentro: $chiavi"

if [[ "$richieste" == *" --pubblico "* && "$chiavi" -ne 0 ]]; then
  echo "::error::Questo APK contiene delle chiavi: non si pubblica."
  exit 1
fi

if [[ "$richieste" == *" --firma-ufficiale "* ]]; then
  attesa=$(grep -oE '^[0-9a-f]{64}$' "$qui/impronta-firma.txt" 2>/dev/null || true)
  if [ -z "$attesa" ]; then
    echo "::warning::impronta-firma.txt non c'è ancora: la firma non è stata confrontata."
  elif [ "$impronta" != "$attesa" ]; then
    echo "::error::La firma non è quella dell'app: questo APK non aggiornerebbe quello installato."
    exit 1
  else
    echo "è la firma dell'app"
  fi
fi
