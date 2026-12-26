package com.rutusdev.edu.hadir;

import android.app.Notification;
import android.os.Bundle;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.browser.trusted.TrustedWebActivityCallbackRemote;

import com.google.androidbrowserhelper.playbilling.digitalgoods.DigitalGoodsRequestHandler;

public class DelegationService extends
        com.google.androidbrowserhelper.trusted.DelegationService {
    @Override
    public void onCreate() {
        super.onCreate();
        registerExtraCommandHandler(new DigitalGoodsRequestHandler(getApplicationContext()));
    }

    @Nullable
    @Override
    public Bundle onExtraCommand(@NonNull String commandName, @NonNull Bundle args,
            @Nullable TrustedWebActivityCallbackRemote callback) {
        if ("checkNotificationPermission".equals(commandName)
                || "getNotificationPermissionRequestPendingIntent".equals(commandName)) {
            return Bundle.EMPTY;
        }
        return super.onExtraCommand(commandName, args, callback);
    }

    @Override
    public boolean onAreNotificationsEnabled(@NonNull String channelName) {
        return false;
    }

    @Override
    public boolean onNotifyNotificationWithChannel(@NonNull String platformTag, int platformId,
            @NonNull Notification notification, @NonNull String channelName) {
        return false;
    }
}
