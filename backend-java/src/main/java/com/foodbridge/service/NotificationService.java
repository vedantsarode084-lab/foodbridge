package com.foodbridge.service;

import com.foodbridge.config.Database;
import com.foodbridge.dao.NotificationDao;
import com.foodbridge.model.Notification;
import com.foodbridge.model.User;

import java.util.List;

public class NotificationService {
    private final NotificationDao dao = new NotificationDao();

    public List<Notification> list(User actor) {
        return Database.read(c -> dao.findByUser(c, actor.id));
    }

    public int markAllRead(User actor) {
        return Database.tx(c -> dao.markAllRead(c, actor.id));
    }
}
