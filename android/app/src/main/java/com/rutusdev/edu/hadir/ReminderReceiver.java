package com.rutusdev.edu.hadir;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import java.util.List;

public class ReminderReceiver extends BroadcastReceiver {
    static final String SALURAN = "pengingat-mengajar";
    static final int NOTIFIKASI_AWAL = 7000;
    private static final long BATAS_TELAT = 15 * 60000L;

    @Override
    public void onReceive(Context c, Intent i) {
        String aksi = i.getAction();
        if (aksi == null) return;
        switch (aksi) {
            case ReminderScheduler.AKSI:
                berbunyi(c, i.getIntExtra(ReminderScheduler.NOMOR, -1), i.getLongExtra(ReminderScheduler.WAKTU, 0));
                break;
            case Intent.ACTION_BOOT_COMPLETED:
            case Intent.ACTION_MY_PACKAGE_REPLACED:
            case Intent.ACTION_TIMEZONE_CHANGED:
            case Intent.ACTION_TIME_CHANGED:
            case AlarmManager.ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED:
                ReminderScheduler.segarkan(c);
                break;
            default:
                break;
        }
    }

    private static void berbunyi(Context c, int nomor, long waktu) {
        List<ReminderData.Baris> semua = ReminderScheduler.daftar(c);
        if (nomor < 0 || nomor >= semua.size() || waktu <= 0) return;
        boolean baru = ReminderScheduler.catatBunyi(c, nomor, waktu);
        long telat = System.currentTimeMillis() - waktu;
        if (baru && telat <= ReminderScheduler.menit(c) * 60000L + BATAS_TELAT) tampilkan(c, nomor, semua.get(nomor));
        ReminderScheduler.jadwalkanSetelah(c, nomor, waktu);
    }

    private static NotificationManager pengelola(Context c) {
        return (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
    }

    static void siapkanSaluran(Context c) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationChannel s = new NotificationChannel(SALURAN, c.getString(R.string.reminderChannel), NotificationManager.IMPORTANCE_HIGH);
        s.setDescription(c.getString(R.string.reminderChannelNote));
        pengelola(c).createNotificationChannel(s);
    }

    static boolean notifikasiAktif(Context c) {
        NotificationManager n = pengelola(c);
        if (!n.areNotificationsEnabled()) return false;
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return true;
        NotificationChannel s = n.getNotificationChannel(SALURAN);
        return s == null || s.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    static void hapusNotifikasi(Context c) {
        for (int i = 0; i < ReminderData.MAKS_BARIS; i++) pengelola(c).cancel(NOTIFIKASI_AWAL + i);
    }

    @SuppressWarnings("deprecation")
    private static void tampilkan(Context c, int nomor, ReminderData.Baris b) {
        siapkanSaluran(c);
        PendingIntent buka = PendingIntent.getActivity(c, 0,
                new Intent(c, LauncherActivity.class).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder n = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(c, SALURAN)
                : new Notification.Builder(c).setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_ALL);
        n.setSmallIcon(R.drawable.ic_reminder)
                .setColor(0xFF0369A1)
                .setContentTitle(c.getString(R.string.reminderNotifTitle, b.pukul(), b.kelas))
                .setCategory(Notification.CATEGORY_REMINDER)
                .setContentIntent(buka)
                .setAutoCancel(true);
        if (!b.rincian().isEmpty()) n.setContentText(b.rincian());
        pengelola(c).notify(NOTIFIKASI_AWAL + nomor, n.build());
    }
}
