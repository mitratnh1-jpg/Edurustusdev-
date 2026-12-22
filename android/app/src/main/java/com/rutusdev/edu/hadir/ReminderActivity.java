package com.rutusdev.edu.hadir;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.widget.Button;
import android.widget.RadioGroup;
import android.widget.TextView;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.List;
import java.util.Locale;

public class ReminderActivity extends Activity {
    private static final String TAHAP = "tahap";
    private static final int TANYA = 0;
    private static final int TERPASANG = 1;
    private static final int MATI = 2;
    private static final int KODE_IZIN = 71;

    private int tahap = TANYA;
    private boolean matikan;
    private List<ReminderData.Baris> baru;

    @Override
    protected void onCreate(Bundle simpanan) {
        super.onCreate(simpanan);
        setContentView(R.layout.activity_reminder);
        setFinishOnTouchOutside(false);
        Uri uri = getIntent().getData();
        matikan = ReminderData.mintaMatikan(uri);
        baru = matikan ? null : ReminderData.dariTautan(uri);
        if (simpanan == null) {
            int menit = ReminderScheduler.menit(this);
            ((RadioGroup) findViewById(R.id.reminderMinutes)).check(menit == 5 ? R.id.reminder5 : menit == 15 ? R.id.reminder15 : R.id.reminder10);
        } else {
            tahap = simpanan.getInt(TAHAP, TANYA);
        }
        findViewById(R.id.reminderClose).setOnClickListener(v -> finish());
        findViewById(R.id.reminderConfirm).setOnClickListener(v -> setuju());
        findViewById(R.id.reminderNotifButton).setOnClickListener(v -> bukaPengaturanNotifikasi());
        findViewById(R.id.reminderExactButton).setOnClickListener(v -> bukaPengaturanAlarm());
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (tahap == TERPASANG) ReminderScheduler.susunUlang(this);
        gambar();
    }

    @Override
    protected void onSaveInstanceState(Bundle simpanan) {
        super.onSaveInstanceState(simpanan);
        simpanan.putInt(TAHAP, tahap);
    }

    @Override
    public void onRequestPermissionsResult(int kode, String[] izin, int[] hasil) {
        super.onRequestPermissionsResult(kode, izin, hasil);
        gambar();
    }

    private void setuju() {
        if (matikan) {
            ReminderScheduler.matikan(this);
            tahap = MATI;
            gambar();
            return;
        }
        if (baru == null) return;
        int pilihan = ((RadioGroup) findViewById(R.id.reminderMinutes)).getCheckedRadioButtonId();
        ReminderScheduler.pasang(this, baru, pilihan == R.id.reminder5 ? 5 : pilihan == R.id.reminder15 ? 15 : 10);
        ReminderReceiver.siapkanSaluran(this);
        tahap = TERPASANG;
        gambar();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, KODE_IZIN);
        }
    }

    private void gambar() {
        int lama = ReminderScheduler.daftar(this).size();
        boolean tanyaPasang = tahap == TANYA && !matikan && baru != null;
        boolean tanyaMatikan = tahap == TANYA && matikan && lama > 0;
        tampil(R.id.reminderChoice, tanyaPasang);
        tampil(R.id.reminderList, tanyaPasang);
        tampil(R.id.reminderNotif, tahap == TERPASANG && !ReminderReceiver.notifikasiAktif(this));
        tampil(R.id.reminderExact, tahap == TERPASANG && !ReminderScheduler.bisaTepat(this));
        Button ya = findViewById(R.id.reminderConfirm);
        ya.setVisibility(tanyaPasang || tanyaMatikan ? View.VISIBLE : View.GONE);
        ya.setText(tanyaMatikan ? R.string.reminderOffYes : R.string.reminderOnYes);
        ya.setBackgroundResource(tanyaMatikan ? R.drawable.reminder_button_red : R.drawable.reminder_button_blue);
        ((Button) findViewById(R.id.reminderClose)).setText(tanyaPasang || tanyaMatikan ? R.string.reminderCancel : R.string.reminderClose);

        String judul;
        String isi;
        if (tanyaPasang) {
            judul = getString(R.string.reminderOnTitle);
            isi = getString(R.string.reminderOnBody, baru.size()) + (lama > 0 ? " " + getString(R.string.reminderOnReplace, lama) : "");
            ((TextView) findViewById(R.id.reminderList)).setText(tulisDaftar());
        } else if (tanyaMatikan) {
            judul = getString(R.string.reminderOffTitle);
            isi = getString(R.string.reminderOffBody, lama);
        } else if (tahap == TERPASANG && lama > 0) {
            judul = getString(R.string.reminderDoneTitle);
            isi = getString(R.string.reminderDoneBody, lama, ReminderScheduler.menit(this), tulisWaktu(ReminderScheduler.terdekat(this)));
        } else if (tahap == MATI || matikan) {
            judul = getString(tahap == MATI ? R.string.reminderOffDone : R.string.reminderNoneTitle);
            isi = getString(tahap == MATI ? R.string.reminderOffDoneBody : R.string.reminderNoneBody);
        } else {
            judul = getString(R.string.reminderBadTitle);
            isi = getString(R.string.reminderBadBody);
        }
        ((TextView) findViewById(R.id.reminderHead)).setText(judul);
        ((TextView) findViewById(R.id.reminderBody)).setText(isi);
    }

    private void tampil(int id, boolean ya) {
        findViewById(id).setVisibility(ya ? View.VISIBLE : View.GONE);
    }

    private String tulisDaftar() {
        String[] hari = getResources().getStringArray(R.array.reminderDays);
        StringBuilder s = new StringBuilder();
        for (ReminderData.Baris b : baru) {
            if (s.length() > 0) s.append('\n');
            s.append(hari[b.hari - 1]).append(' ').append(b.pukul()).append("  ").append(b.kelas);
            if (!b.rincian().isEmpty()) s.append(" · ").append(b.rincian());
        }
        return s.toString();
    }

    private static String tulisWaktu(long waktu) {
        return new SimpleDateFormat("EEEE, d MMMM yyyy 'pukul' HH.mm", new Locale("id", "ID")).format(new Date(waktu));
    }

    private void bukaPengaturanNotifikasi() {
        Intent i = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())
                : rincianAplikasi();
        buka(i);
    }

    private void bukaPengaturanAlarm() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            buka(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.fromParts("package", getPackageName(), null)));
        }
    }

    private Intent rincianAplikasi() {
        return new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null));
    }

    private void buka(Intent i) {
        try {
            startActivity(i);
        } catch (ActivityNotFoundException tidakAda) {
            startActivity(rincianAplikasi());
        }
    }
}
