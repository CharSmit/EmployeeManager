import { useEffect, useState } from "react";
import { useMsal } from "@azure/msal-react";
import { useNavigate } from "react-router-dom";
import TopMenu from "./topMenu";
import DashboardBoard from "./dashboardBoard";
import UserManagement from "./userManagement";
import UserEditModal from "./userEdit";

const Dashboard = () => {
  const { instance, accounts } = useMsal();
  const account = instance.getActiveAccount() || accounts[0];
  const entraId = account?.idTokenClaims?.oid;
  const navigate = useNavigate();

  const [chats, setChats] = useState([]);
  const [messages, setMessages] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [events, setEvents] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedUserDetails, setSelectedUserDetails] = useState(null);
  const [loadingUserDetails, setLoadingUserDetails] = useState(false);
  const [editDepartment, setEditDepartment] = useState("");
  const [editJobTitle, setEditJobTitle] = useState("");
  const [editManager, setEditManager] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveResult, setSaveResult] = useState(null);
  const [allGroups, setAllGroups] = useState([]);
  const [groupSearch, setGroupSearch] = useState("");

  const styles = {
    board: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
      gap: "16px",
      padding: "1rem"
    },
    column: {
      background: "#f4f4f2",
      borderRadius: "12px",
      border: "0.5px solid #ddd",
      padding: "12px"
    },
    colHeader: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: "12px"
    },
    colTitle: {
      fontSize: "14px",
      fontWeight: "500"
    },
    colCount: {
      background: "#fff",
      border: "0.5px solid #ddd",
      borderRadius: "999px",
      fontSize: "12px",
      padding: "2px 8px",
      color: "#666"
    },
    card: {
      background: "#fff",
      borderRadius: "8px",
      border: "0.5px solid #ddd",
      padding: "10px 12px",
      marginBottom: "8px",
      cursor: "pointer"
    },
    cardTitle: {
      fontSize: "13px",
      fontWeight: "500",
      marginBottom: "4px",
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis"
    },
    cardSub: {
      fontSize: "12px",
      color: "#666",
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis"
    },
    badge: {
      display: "inline-block",
      fontSize: "11px",
      padding: "2px 7px",
      borderRadius: "999px",
      marginBottom: "6px",
      fontWeight: "500"
    },
    statRow: {
      display: "flex",
      gap: "8px",
      marginBottom: "12px"
    },
    stat: {
      flex: 1,
      background: "#fff",
      borderRadius: "8px",
      border: "0.5px solid #ddd",
      padding: "8px 10px",
      textAlign: "center"
    },
    unreadDot: {
      width: "8px",
      height: "8px",
      borderRadius: "50%",
      background: "#E24B4A",
      flexShrink: 0
    },
    sectionLabel: {
      fontSize: "11px",
      color: "#999",
      textTransform: "uppercase",
      letterSpacing: "0.05em",
      marginBottom: "8px",
      marginTop: "4px"
    }
  };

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

  const getInitials = (u) => u
    ? `${u.firstName?.[0] || ""}${u.surname?.[0] || ""}`.toUpperCase()
    : "?";

  const getBadgeType = (type) => {
    switch (type) {
      case "CHAT_ADDED": return { label: "Chat", style: { background: "#E6F1FB", color: "#185FA5" } };
      case "NEW_MESSAGE": return { label: "Message", style: { background: "#E6F1FB", color: "#185FA5" } };
      case "TICKET_ADDED": return { label: "Ticket", style: { background: "#EAF3DE", color: "#3B6D11" } };
      case "NEW_COMMENT": return { label: "Comment", style: { background: "#FAEEDA", color: "#854F0B" } };
      case "EVENT_ADDED": return { label: "Event", style: { background: "#EEEDFE", color: "#534AB7" } };
      default: return { label: type, style: { background: "#F1EFE8", color: "#5F5E5A" } };
    }
  };

  const now = new Date();

  const formatTime = (dateStr) => {
    const d = new Date(dateStr);
    const today = new Date();
    const isToday = d.toDateString() === today.toDateString();
    return isToday
      ? `TODAY · ${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`
      : `${d.toLocaleDateString("en-GB", { weekday: "short" }).toUpperCase()} · ${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
  };

  const formatAgo = (dateStr) => {
    const diff = Math.floor((now - new Date(dateStr)) / 1000);
    if (diff < 60) return "just now";
    if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} hr ago`;
    return `${Math.floor(diff / 86400)} days ago`;
  };

  useEffect(() => {
    if (!entraId) return;

    fetch(`http://localhost:5001/api/chat/${entraId}`)
      .then(res => res.json())
      .then(data => setChats(Array.isArray(data) ? data.filter(c => c._id) : []));

    fetch(`http://localhost:5001/api/ticket/${entraId}`)
      .then(res => res.json())
      .then(data => setTickets(Array.isArray(data) ? data : []));

    fetch(`http://localhost:5001/api/calendar/${entraId}`)
      .then(res => res.json())
      .then(data => setEvents(Array.isArray(data) ? data : []));

    fetch(`http://localhost:5001/api/notifications/${entraId}`)
      .then(res => res.json())
      .then(data => setNotifications(Array.isArray(data) ? data : []));

    fetch(`http://localhost:5001/api/users`)
      .then(res => res.json())
      .then(data => {
        const found = data.find(u => u.entraId === entraId);
        setUser(found || null);
        setAllUsers(Array.isArray(data) ? data : []);
      });

    fetch(`http://localhost:5001/api/admin/check/${entraId}`)
      .then(res => res.json())
      .then(d => setIsAdmin(d.isAdmin))
      .catch(() => setIsAdmin(false));

    fetch(`http://localhost:5001/api/groups/sync`)
      .then(res => res.json())
      .then(data => setAllGroups(Array.isArray(data) ? data : []));
  }, [entraId]);

  useEffect(() => {
    if (!chats.length) return;
    Promise.all(
      chats.slice(0, 5).map(chat =>
        fetch(`http://localhost:5001/api/messages/${chat._id}`)
          .then(res => res.json())
          .then(msgs => ({ chat, msgs: Array.isArray(msgs) ? msgs : [] }))
      )
    ).then(results => setMessages(results));
  }, [chats]);

  const openUserModal = async (u) => {
    setSelectedUser(u);
    setLoadingUserDetails(true);
    setSaveResult(null);
    const res = await fetch(`http://localhost:5001/api/admin/user/${u.entraId}`);
    const data = await res.json();
    setSelectedUserDetails(data);
    setEditDepartment(data.user?.department || "");
    setEditJobTitle(data.user?.jobTitle || "");
    setEditManager(data.user?.manager || "");
    setLoadingUserDetails(false);
  };

  const saveUser = async () => {
    setSaving(true);
    setSaveResult(null);
    const res = await fetch(`http://localhost:5001/api/admin/user/${selectedUser.entraId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        department: editDepartment,
        jobTitle: editJobTitle,
        manager: editManager
      })
    });
    setSaving(false);
    setSaveResult(res.ok ? "success" : "error");
  };

  const removeFromGroup = async (groupId) => {
    await fetch(`http://localhost:5001/api/admin/user/${selectedUser.entraId}/group/${groupId}`, {
      method: "DELETE"
    });
    const res = await fetch(`http://localhost:5001/api/admin/user/${selectedUser.entraId}`);
    const data = await res.json();
    setSelectedUserDetails(data);
  };

  const addToGroup = async (groupId) => {
    await fetch(`http://localhost:5001/api/groups/${groupId}/add-member`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entraUserId: selectedUser.entraId })
    });
    const res = await fetch(`http://localhost:5001/api/admin/user/${selectedUser.entraId}`);
    const data = await res.json();
    setSelectedUserDetails(data);
  };

  const unreadChats = messages.filter(({ msgs }) =>
    msgs.some(m => !m.readBy?.some(r => r.userId === entraId))
  );

  const priorityTickets = tickets.filter(t => t.priority);
  const onboardingTickets = tickets.filter(t => t.ticketType === "ONBOARDING");
  const supportTickets = tickets.filter(t => t.ticketType === "SUPPORT");

  const upcomingEvents = events
    .filter(e => new Date(e.start) >= now)
    .sort((a, b) => new Date(a.start) - new Date(b.start));
  const nextEvent = upcomingEvents[0];

  const unreadNotifications = notifications.filter(n => !n.isRead);

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
      <TopMenu />

      <DashboardBoard
        unreadChats={unreadChats}
        tickets={tickets}
        priorityTickets={priorityTickets}
        onboardingTickets={onboardingTickets}
        supportTickets={supportTickets}
        upcomingEvents={upcomingEvents}
        nextEvent={nextEvent}
        unreadNotifications={unreadNotifications}
        formatTime={formatTime}
        formatAgo={formatAgo}
        getInitials={getInitials}
        getBadgeType={getBadgeType}
        getNotificationLink={getNotificationLink}
        user={user}
        navigate={navigate}
        styles={styles}
      />

      {isAdmin && (
        <UserManagement
          allUsers={allUsers}
          userSearch={userSearch}
          setUserSearch={setUserSearch}
          openUserModal={openUserModal}
          getInitials={getInitials}
          styles={styles}
        />
      )}

      {selectedUser && (
        <UserEditModal
          selectedUser={selectedUser}
          selectedUserDetails={selectedUserDetails}
          loadingUserDetails={loadingUserDetails}
          editDepartment={editDepartment}
          setEditDepartment={setEditDepartment}
          editJobTitle={editJobTitle}
          setEditJobTitle={setEditJobTitle}
          editManager={editManager}
          setEditManager={setEditManager}
          saving={saving}
          saveResult={saveResult}
          saveUser={saveUser}
          removeFromGroup={removeFromGroup}
          addToGroup={addToGroup}
          allGroups={allGroups}
          groupSearch={groupSearch}
          setGroupSearch={setGroupSearch}
          onClose={() => { setSelectedUser(null); setSelectedUserDetails(null); setSaveResult(null); }}
          styles={styles}
        />
      )}
    </div>
  );
};

export default Dashboard;