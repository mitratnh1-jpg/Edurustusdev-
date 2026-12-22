package com.rutusdev.edu.hadir;

import android.net.Uri;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

final class ReminderData {
    static final int MAKS_BARIS = 100;
    static final int MAKS_SANDI = 120000;
    private static final int MAKS_KELAS = 60;
    private static final int MAKS_MAPEL = 120;
    private static final int MAKS_RUANG = 60;

    static final class Baris {
        final int hari;
        final String mulai;
        final String kelas;
        final String mapel;
        final String ruang;

        Baris(int hari, String mulai, String kelas, String mapel, String ruang) {
            this.hari = hari;
            this.mulai = mulai;
            this.kelas = kelas;
            this.mapel = mapel;
            this.ruang = ruang;
        }

        int jam() {
            return Integer.parseInt(mulai.substring(0, 2));
        }

        int menit() {
            return Integer.parseInt(mulai.substring(3));
        }

        String pukul() {
            return mulai.replace(':', '.');
        }

        String rincian() {
            if (mapel.isEmpty()) return ruang;
            return ruang.isEmpty() ? mapel : mapel + " · " + ruang;
        }
    }

    private ReminderData() {}

    private static boolean tautanSah(Uri uri) {
        return uri != null && uri.isHierarchical() && "hadirguru".equals(uri.getScheme()) && "reminder".equals(uri.getHost());
    }

    static boolean mintaMatikan(Uri uri) {
        return tautanSah(uri) && "mati".equals(uri.getQueryParameter("a"));
    }

    static List<Baris> dariTautan(Uri uri) {
        if (!tautanSah(uri)) return null;
        String sandi = uri.getQueryParameter("d");
        if (sandi == null || sandi.isEmpty() || sandi.length() > MAKS_SANDI) return null;
        try {
            return dariJson(new String(Base64.decode(sandi, Base64.URL_SAFE), StandardCharsets.UTF_8));
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    static List<Baris> dariJson(String json) {
        try {
            JSONObject data = new JSONObject(json);
            if (!Integer.valueOf(1).equals(data.get("v"))) return null;
            JSONArray semua = data.getJSONArray("j");
            if (semua.length() == 0 || semua.length() > MAKS_BARIS) return null;
            List<Baris> hasil = new ArrayList<>();
            for (int i = 0; i < semua.length(); i++) {
                Baris b = baca(semua.getJSONArray(i));
                if (b == null) return null;
                hasil.add(b);
            }
            return hasil;
        } catch (JSONException | StackOverflowError e) {
            return null;
        }
    }

    static String keJson(List<Baris> semua) {
        try {
            JSONArray j = new JSONArray();
            for (Baris b : semua) {
                j.put(new JSONArray().put(b.hari).put(b.mulai).put(b.kelas).put(b.mapel).put(b.ruang));
            }
            return new JSONObject().put("v", 1).put("j", j).toString();
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    private static Baris baca(JSONArray a) throws JSONException {
        if (a.length() != 5 || !(a.get(0) instanceof Integer)) return null;
        int hari = a.getInt(0);
        if (hari < 1 || hari > 7) return null;
        for (int i = 1; i < 5; i++) if (!(a.get(i) instanceof String)) return null;
        String mulai = a.getString(1);
        if (!mulai.matches("([01][0-9]|2[0-3]):[0-5][0-9]")) return null;
        String kelas = rapikan(a.getString(2), MAKS_KELAS);
        String mapel = rapikan(a.getString(3), MAKS_MAPEL);
        String ruang = rapikan(a.getString(4), MAKS_RUANG);
        if (kelas == null || kelas.isEmpty() || mapel == null || ruang == null) return null;
        return new Baris(hari, mulai, kelas, mapel, ruang);
    }

    private static String rapikan(String teks, int maks) {
        if (teks.length() > maks) return null;
        return teks.replaceAll("[\\p{Cc}\\p{Cf}\\p{Zl}\\p{Zp}\\s]+", " ").trim();
    }
}
