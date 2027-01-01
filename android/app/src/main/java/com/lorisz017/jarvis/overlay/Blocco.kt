package com.lorisz017.jarvis.overlay

import android.app.KeyguardManager
import android.content.Context

/**
 * Se adesso serve sbloccare il telefono: codice, impronta o volto.
 *
 * Conta il blocco vero, non la schermata: un telefono senza codice non è mai
 * bloccato, e uno appena riconosciuto dal volto non lo è più anche se la
 * schermata di blocco è ancora lì.
 */
object Blocco {
    fun attivo(contesto: Context): Boolean {
        val guardia = contesto.getSystemService(Context.KEYGUARD_SERVICE) as? KeyguardManager
        return guardia?.isDeviceLocked ?: false
    }
}
