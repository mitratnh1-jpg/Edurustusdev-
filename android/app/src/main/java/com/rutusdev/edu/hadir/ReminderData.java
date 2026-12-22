package com.rutusdev.edu.hadir;

import android.net.Uri;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.nio.charset.StandardCharsets;

final class ReminderData {
    static final int TIDAK_SAH = -1;
    static final int MAKS_BARIS = 100;
    static final int MAKS_SANDI = 120000;

    private ReminderData() {}

    static String ambil(Uri uri) {
        if (uri == null || !uri.isHierarchical()) return null;
        if (!"hadirguru".equals(uri.getScheme()) || !"reminder".equals(uri.getHost())) return null;
        return uri.getQueryParameter("d");
    }

    static int hitung(String sandi) {
        if (sandi == null || sandi.isEmpty() || sandi.length() > MAKS_SANDI) return TIDAK_SAH;
        try {
            byte[] isi = Base64.decode(sandi, Base64.URL_SAFE);
            JSONObject data = new JSONObject(new String(isi, StandardCharsets.UTF_8));
            JSONArray baris = data.getJSONArray("j");
            if (data.getInt("v") != 1 || baris.length() > MAKS_BARIS) return TIDAK_SAH;
            for (int i = 0; i < baris.length(); i++) {
                if (baris.getJSONArray(i).length() != 5) return TIDAK_SAH;
            }
            return baris.length();
        } catch (IllegalArgumentException | JSONException | StackOverflowError e) {
            return TIDAK_SAH;
        }
    }
}
