package com.rutusdev.edu.hadir;

import android.app.Activity;
import android.os.Bundle;
import android.widget.TextView;

public class ReminderActivity extends Activity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_reminder);
        int jumlah = ReminderData.hitung(ReminderData.ambil(getIntent().getData()));
        TextView hasil = findViewById(R.id.reminderResult);
        hasil.setText(jumlah == ReminderData.TIDAK_SAH
                ? getString(R.string.reminderInvalid)
                : getString(R.string.reminderCount, jumlah));
        findViewById(R.id.reminderClose).setOnClickListener(v -> finish());
    }
}
