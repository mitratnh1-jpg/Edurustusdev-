package com.rutusdev.edu.hadir;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import java.util.Calendar;
import java.util.Collections;
import java.util.List;

final class ReminderScheduler {
    static final String AKSI = "com.rutusdev.edu.hadir.PENGINGAT";
    static final String NOMOR = "nomor";
    static final String WAKTU = "waktu";
    static final int MENIT_BAWAAN = 10;
    private static final String BERKAS = "pengingat";
    private static final String JADWAL = "jadwal";
    private static final String MENIT = "menit";
    private static final String SEJAK = "sejak";
    private static final String BUNYI = "bunyi.";

    private ReminderScheduler() {}

    private static SharedPreferences simpanan(Context c) {
        return c.getSharedPreferences(BERKAS, Context.MODE_PRIVATE);
    }

    static boolean menitSah(int menit) {
        return menit == 5 || menit == 10 || menit == 15;
    }

    static int menit(Context c) {
        int menit = simpanan(c).getInt(MENIT, MENIT_BAWAAN);
        return menitSah(menit) ? menit : MENIT_BAWAAN;
    }

    static List<ReminderData.Baris> daftar(Context c) {
        String json = simpanan(c).getString(JADWAL, null);
        List<ReminderData.Baris> semua = json == null ? null : ReminderData.dariJson(json);
        return semua == null ? Collections.<ReminderData.Baris>emptyList() : semua;
    }

    static synchronized void pasang(Context c, List<ReminderData.Baris> semua, int menit) {
        simpanan(c).edit().clear().putLong(SEJAK, System.currentTimeMillis()).putString(JADWAL, ReminderData.keJson(semua)).putInt(MENIT, menit).commit();
        susunUlang(c);
    }

    static synchronized void matikan(Context c) {
        simpanan(c).edit().clear().commit();
        susunUlang(c);
        ReminderReceiver.hapusNotifikasi(c);
    }

    static synchronized void susunUlang(Context c) {
        List<ReminderData.Baris> semua = daftar(c);
        long sekarang = System.currentTimeMillis();
        for (int i = 0; i < ReminderData.MAKS_BARIS; i++) {
            if (i < semua.size()) jadwalkan(c, i, terlewat(c, i, semua.get(i), sekarang));
            else batalkan(c, i);
        }
    }

    private static long terlewat(Context c, int nomor, ReminderData.Baris b, long sekarang) {
        SharedPreferences s = simpanan(c);
        long waktu = berikutnya(b, 0, sekarang) - menit(c) * 60000L;
        long batas = Math.max(s.getLong(SEJAK, 0), s.getLong(BUNYI + nomor, 0));
        return waktu > sekarang || waktu > batas ? waktu : berikutnya(b, menit(c), sekarang);
    }

    static synchronized boolean catatBunyi(Context c, int nomor, long waktu) {
        SharedPreferences s = simpanan(c);
        if (s.getLong(BUNYI + nomor, 0) == waktu) return false;
        s.edit().putLong(BUNYI + nomor, waktu).commit();
        return true;
    }

    static void segarkan(Context c) {
        if (!daftar(c).isEmpty()) susunUlang(c);
    }

    static synchronized void jadwalkanSetelah(Context c, int nomor, long waktu) {
        List<ReminderData.Baris> semua = daftar(c);
        if (nomor >= 0 && nomor < semua.size()) jadwalkan(c, nomor, berikutnya(semua.get(nomor), menit(c), Math.max(waktu, System.currentTimeMillis())));
    }

    static long berikutnya(ReminderData.Baris b, int menit, long setelah) {
        Calendar k = Calendar.getInstance();
        k.setTimeInMillis(setelah);
        int hariIni = (k.get(Calendar.DAY_OF_WEEK) + 5) % 7 + 1;
        k.add(Calendar.DAY_OF_YEAR, (b.hari - hariIni + 7) % 7);
        k.set(Calendar.HOUR_OF_DAY, b.jam());
        k.set(Calendar.MINUTE, b.menit());
        k.set(Calendar.SECOND, 0);
        k.set(Calendar.MILLISECOND, 0);
        long selisih = menit * 60000L;
        if (k.getTimeInMillis() - selisih <= setelah) k.add(Calendar.DAY_OF_YEAR, 7);
        return k.getTimeInMillis() - selisih;
    }

    static long terdekat(Context c) {
        long hasil = Long.MAX_VALUE;
        long sekarang = System.currentTimeMillis();
        for (ReminderData.Baris b : daftar(c)) hasil = Math.min(hasil, berikutnya(b, menit(c), sekarang));
        return hasil;
    }

    static boolean bisaTepat(Context c) {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.S || pengatur(c).canScheduleExactAlarms();
    }

    private static AlarmManager pengatur(Context c) {
        return (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
    }

    private static Intent niat(Context c) {
        return new Intent(c, ReminderReceiver.class).setAction(AKSI);
    }

    private static void jadwalkan(Context c, int nomor, long waktu) {
        PendingIntent p = PendingIntent.getBroadcast(c, nomor, niat(c).putExtra(NOMOR, nomor).putExtra(WAKTU, waktu),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager a = pengatur(c);
        if (bisaTepat(c)) {
            try {
                a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, waktu, p);
                return;
            } catch (SecurityException ditolak) {
                a.cancel(p);
            }
        }
        a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, waktu, p);
    }

    private static void batalkan(Context c, int nomor) {
        PendingIntent p = PendingIntent.getBroadcast(c, nomor, niat(c), PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
        if (p == null) return;
        pengatur(c).cancel(p);
        p.cancel();
    }
}
