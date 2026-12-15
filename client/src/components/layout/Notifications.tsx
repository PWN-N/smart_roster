
import { useState } from "react";
import {
  Bell,
  CheckCheck,
  CalendarDays,
  AlertCircle,
  Users,
  X,
} from "lucide-react";

import "./Notifications.css";

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  time: string;
  type: "roster" | "leave" | "employee";
  read: boolean;
}

interface NotificationsProps {
  initialNotifications?: NotificationItem[];
}

const defaultNotifications: NotificationItem[] = [
  {
    id: 1,
    title: "Roster generation completed",
    message: "The December roster is ready for review.",
    time: "10 minutes ago",
    type: "roster",
    read: false,
  },
  {
    id: 2,
    title: "Leave request received",
    message: "A new employee leave request needs approval.",
    time: "1 hour ago",
    type: "leave",
    read: false,
  },
  {
    id: 3,
    title: "New employee added",
    message: "A new employee was added to your workspace.",
    time: "Yesterday",
    type: "employee",
    read: true,
  },
];

function Notifications({
  initialNotifications = defaultNotifications,
}: NotificationsProps) {
  const [isOpen, setIsOpen] = useState(false);

  const [notifications, setNotifications] =
    useState<NotificationItem[]>(initialNotifications);

  const unreadCount = notifications.filter(
    (notification) => !notification.read
  ).length;

  const markAsRead = (id: number) => {
    setNotifications((previous) =>
      previous.map((notification) =>
        notification.id === id
          ? { ...notification, read: true }
          : notification
      )
    );
  };

  const markAllAsRead = () => {
    setNotifications((previous) =>
      previous.map((notification) => ({
        ...notification,
        read: true,
      }))
    );
  };

  const getNotificationIcon = (type: NotificationItem["type"]) => {
    switch (type) {
      case "roster":
        return <CalendarDays size={18} />;

      case "leave":
        return <AlertCircle size={18} />;

      case "employee":
        return <Users size={18} />;
    }
  };

  return (
    <div className="notification-wrapper">
      <button
        className="notification-trigger"
        onClick={() => setIsOpen((previous) => !previous)}
        aria-label={`Notifications, ${unreadCount} unread`}
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <Bell size={19} />

        {unreadCount > 0 && (
          <span className="notification-count">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="notification-dropdown">
          <div className="notification-header">
            <div>
              <h3>Notifications</h3>
              <p>
                {unreadCount} unread notification
                {unreadCount !== 1 ? "s" : ""}
              </p>
            </div>

            <button
              className="notification-close"
              onClick={() => setIsOpen(false)}
              aria-label="Close notifications"
            >
              <X size={17} />
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              className="mark-all-read"
              onClick={markAllAsRead}
            >
              <CheckCheck size={15} />
              Mark all as read
            </button>
          )}

          <div className="notification-list">
            {notifications.length === 0 ? (
              <div className="notification-empty">
                <Bell size={25} />
                <p>You're all caught up!</p>
                <span>No notifications available.</span>
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`notification-item ${
                    notification.read ? "read" : "unread"
                  }`}
                >
                  <div className="notification-icon">
                    {getNotificationIcon(notification.type)}
                  </div>

                  <div className="notification-details">
                    <h4>{notification.title}</h4>
                    <p>{notification.message}</p>
                    <span>{notification.time}</span>
                  </div>

                  {!notification.read && (
                    <button
                      className="mark-read-button"
                      onClick={() => markAsRead(notification.id)}
                      aria-label={`Mark ${notification.title} as read`}
                      title="Mark as read"
                    />
                  )}
                </div>
              ))
            )}
          </div>

          <div className="notification-footer">
            <span>Smart Roster</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default Notifications;
