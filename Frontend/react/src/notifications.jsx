import { useEffect, useState } from "react";
import { useMsal } from "@azure/msal-react";
import { useNavigate } from "react-router-dom";
import TopMenu from "./topMenu";
import socket from "./socket";

const Notifications = () => {
  const { instance, accounts } = useMsal();
  const account = instance.getActiveAccount() || accounts[0];
  const entraId = account?.idTokenClaims?.oid;
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const getNotificationLink = (notification) => {
    switch (notification.type) {
      case "CHAT_ADDED":
      case "NEW_MESSAGE":
        return "/messages";
      case "TICKET_ADDED":
      case "NEW_COMMENT":
        return `/tickets/${notification.relatedId}`;
      case "EVENT_ADDED":
        return "/calendar";
      default:
        return null;
    }
  };

  const getBadge = (type) => {
    switch (type) {
      case "CHAT_ADDED": return { label: "Chat", bg: "#eff6ff", color: "#1d4ed8" };
      case "NEW_MESSAGE": return { label: "Message", bg: "#eff6ff", color: "#1d4ed8" };
      case "TICKET_ADDED": return { label: "Ticket", bg: "#f0fdf4", color: "#15803d" };
      case "NEW_COMMENT": return { label: "Comment", bg: "#fffbeb", color: "#b45309" };
      case "EVENT_ADDED": return { label: "Event", bg: "#f5f3ff", color: "#7c3aed" };
      default: return { label: type, bg: "#f3f4f6", color: "#6b7280" };
    }
  };

  const loadNotifications = async () => {
    if (!entraId) return;
    const res = await fetch(`http://localhost:5001/api/notifications/${entraId}`);
    const data = await res.json();
    setNotifications(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  useEffect(() => {
    loadNotifications();
  }, [entraId]);

  useEffect(() => {
    if (entraId) {
      socket.emit("joinUserRoom", entraId);
    }
  }, [entraId]);

  useEffect(() => {
    const handler = (notification) => {
      setNotifications(prev => [notification, ...prev]);
    };
    socket.on("notification", handler);
    return () => socket.off("notification", handler);
  }, []);

  const markReadAndNavigate = async (n) => {
    await fetch(
      `http://localhost:5001/api/notifications/${n._id}/read`,
      { method: "PUT" }
    );
    setNotifications(prev =>
      prev.map(notif =>
        notif._id === n._id ? { ...notif, isRead: true } : notif
      )
    );
    const link = getNotificationLink(n);
    if (link) navigate(link);
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: "#f7f8fa" }}>
      <TopMenu />

      <div style={{ flex: 1, overflowY: "auto", padding: "2rem" }}>
        <div style={{ maxWidth: "680px", margin: "0 auto" }}>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: "20px", fontWeight: "700", color: "#111827" }}>Notifications</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#6b7280" }}>
                {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
              </p>
            </div>
          </div>

          {loading && (
            <p style={{ fontSize: "14px", color: "#9ca3af", textAlign: "center", padding: "2rem" }}>Loading...</p>
          )}

          {!loading && notifications.length === 0 && (
            <div style={{
              textAlign: "center", padding: "3rem",
              background: "#fff", borderRadius: "12px",
              border: "1px solid #e8eaed", color: "#9ca3af", fontSize: "14px"
            }}>
              No notifications yet
            </div>
          )}

          {notifications.map(n => {
            const badge = getBadge(n.type);
            return (
              <div
                key={n._id}
                onClick={() => markReadAndNavigate(n)}
                style={{
                  display: "flex", alignItems: "flex-start", gap: "14px",
                  padding: "1rem 1.25rem", marginBottom: "8px",
                  borderRadius: "12px", cursor: "pointer",
                  background: n.isRead ? "#fff" : "#eff6ff",
                  border: `1px solid ${n.isRead ? "#e8eaed" : "#bfdbfe"}`,
                  transition: "all 0.15s"
                }}
              >
                <div style={{
                  width: "8px", height: "8px", borderRadius: "50%",
                  background: n.isRead ? "transparent" : "#2563eb",
                  flexShrink: 0, marginTop: "6px"
                }} />

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                    <span style={{
                      fontSize: "11px", fontWeight: "600", padding: "2px 8px",
                      borderRadius: "999px", background: badge.bg, color: badge.color
                    }}>
                      {badge.label}
                    </span>
                    <span style={{ fontSize: "12px", color: "#9ca3af" }}>
                      {new Date(n.createdAt).toLocaleString("en-GB", {
                        day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit"
                      })}
                    </span>
                  </div>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#111827", marginBottom: "2px" }}>
                    {n.title}
                  </div>
                  <div style={{ fontSize: "13px", color: "#6b7280" }}>
                    {n.body}
                  </div>
                </div>

                {!n.isRead && (
                  <div style={{
                    fontSize: "11px", color: "#2563eb", fontWeight: "600",
                    flexShrink: 0, marginTop: "2px"
                  }}>
                    New
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Notifications;