import { NavLink } from "react-router-dom";
import { useEffect, useState } from "react";
import { useMsal } from "@azure/msal-react";
import socket from "./socket";

function TopMenu() {
  const { instance, accounts } = useMsal();
  const account = instance.getActiveAccount() || accounts[0];
  const entraId = account?.idTokenClaims?.oid;
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const loadNotifications = async () => {
      if (!entraId) return;
      const res = await fetch(`http://localhost:5001/api/notifications/${entraId}`);
      const data = await res.json();
      const unread = Array.isArray(data) ? data.filter(n => !n.isRead).length : 0;
      setUnreadCount(unread);
    };
    loadNotifications();
  }, [entraId]);

  useEffect(() => {
    if (entraId) {
      socket.emit("joinUserRoom", entraId);
    }
  }, [entraId]);

  useEffect(() => {
    const handler = () => {
      setUnreadCount(prev => prev + 1);
    };
    socket.on("notification", handler);
    return () => socket.off("notification", handler);
  }, []);

  const navLink = (to, label, badge = null) => (
    <NavLink
      to={to}
      style={({ isActive }) => ({
        display: "flex",
        alignItems: "center",
        gap: "6px",
        color: isActive ? "#fff" : "#9ca3af",
        textDecoration: "none",
        fontSize: "14px",
        fontWeight: isActive ? "600" : "400",
        padding: "6px 10px",
        borderRadius: "8px",
        background: isActive ? "rgba(255,255,255,0.1)" : "transparent",
        transition: "all 0.15s"
      })}
    >
      {label}
      {badge}
    </NavLink>
  );

  return (
    <nav style={{
      display: "flex",
      alignItems: "center",
      gap: "4px",
      padding: "0 1rem",
      background: "#111827",
      height: "52px",
      borderBottom: "1px solid rgba(255,255,255,0.08)",
      flexShrink: 0
    }}>
      <div style={{
        fontSize: "15px",
        fontWeight: "700",
        color: "#fff",
        marginRight: "1rem",
        letterSpacing: "-0.02em",
        paddingRight: "1rem",
        borderRight: "1px solid rgba(255,255,255,0.15)"
      }}>
        IT Portal
      </div>

      {navLink("/dashboard", "Dashboard")}
      {navLink("/tickets", "Tickets")}
      {navLink("/messages", "Messages")}
      {navLink("/calendar", "Calendar")}
      {navLink("/group-assigns", "Group Assignment")}
      {navLink("/notifications", "Notifications",
        unreadCount > 0 && (
          <span style={{
            background: "#ef4444",
            color: "#fff",
            borderRadius: "999px",
            padding: "1px 7px",
            fontSize: "11px",
            fontWeight: "700",
            lineHeight: "1.6"
          }}>
            {unreadCount}
          </span>
        )
      )}
    </nav>
  );
}

export default TopMenu;