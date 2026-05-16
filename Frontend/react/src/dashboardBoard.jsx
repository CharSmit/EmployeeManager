const DashboardBoard = ({
    unreadChats,
    tickets,
    priorityTickets,
    onboardingTickets,
    supportTickets,
    upcomingEvents,
    nextEvent,
    unreadNotifications,
    formatTime,
    formatAgo,
    getInitials,
    getBadgeType,
    getNotificationLink,
    user,
    navigate,
    styles
  }) => {
    return (
      <div style={styles.board}>
  
        <div style={styles.column}>
          <div style={styles.colHeader}>
            <span style={styles.colTitle}>Messages</span>
            <span style={styles.colCount}>{unreadChats.length} unread</span>
          </div>
          {unreadChats.length === 0 && (
            
            <div style={{ ...styles.cardSub, padding: "0.5rem 0" }}>No unread messages</div>
          )}
          {unreadChats.slice(0, 4).map(({ chat, msgs }) => {
            const last = msgs[msgs.length - 1];
            return (
              <div key={chat._id} style={styles.card} onClick={() => navigate("/messages")}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                  <div style={styles.unreadDot} />
                  <span style={styles.cardTitle}>{chat.chatName}</span>
                </div>
                <div style={styles.cardSub}>
                  {last ? `${last.senderId?.firstName || "User"}: ${last.text}` : "No messages yet"}
                </div>
                <div style={{ fontSize: "11px", color: "#aaa", marginTop: "4px" }}>
                  {last ? formatAgo(last.sentAt) : ""}
                </div>
              </div>
            );
          })}
        </div>
  
        <div style={styles.column}>
          <div style={styles.colHeader}>
            <span style={styles.colTitle}>Tickets</span>
            <span style={styles.colCount}>{tickets.length} open</span>
          </div>
          <div style={styles.statRow}>
            <div style={styles.stat}>
              <div style={{ fontSize: "22px", fontWeight: "500", color: "#A32D2D" }}>{priorityTickets.length}</div>
              <div style={{ fontSize: "11px", color: "#666", marginTop: "2px" }}>Priority</div>
            </div>
            <div style={styles.stat}>
              <div style={{ fontSize: "22px", fontWeight: "500", color: "#185FA5" }}>{onboardingTickets.length}</div>
              <div style={{ fontSize: "11px", color: "#666", marginTop: "2px" }}>Onboarding</div>
            </div>
            <div style={styles.stat}>
              <div style={{ fontSize: "22px", fontWeight: "500", color: "#3B6D11" }}>{supportTickets.length}</div>
              <div style={{ fontSize: "11px", color: "#666", marginTop: "2px" }}>Support</div>
            </div>
          </div>
          {tickets.slice(0, 3).map(ticket => (
            <div key={ticket._id} style={styles.card} onClick={() => navigate("/tickets")}>
              <span style={{
                ...styles.badge,
                ...(ticket.priority
                  ? { background: "#FCEBEB", color: "#A32D2D" }
                  : ticket.ticketType === "ONBOARDING"
                  ? { background: "#E6F1FB", color: "#185FA5" }
                  : { background: "#FAEEDA", color: "#854F0B" })
              }}>
                {ticket.priority ? "Priority" : ticket.ticketType === "ONBOARDING" ? "Onboarding" : "Support"}
              </span>
              <div style={styles.cardTitle}>
                {ticket.details?.ticketBody?.slice(0, 40) || ticket.details?.onboardedName || "Ticket"}
              </div>
              <div style={styles.cardSub}>{formatAgo(ticket.createdAt)}</div>
            </div>
          ))}
        </div>
  
        <div style={styles.column}>
          <div style={styles.colHeader}>
            <span style={styles.colTitle}>Calendar</span>
            <span style={styles.colCount}>next event</span>
          </div>
          {nextEvent ? (
            <div
              style={{
                ...styles.card,
                borderLeft: "3px solid #378ADD",
                borderRadius: "0 8px 8px 0"
              }}
              onClick={() => navigate("/calendar")}
            >
              <div style={{ fontSize: "11px", color: "#185FA5", fontWeight: "500", marginBottom: "4px" }}>
                {formatTime(nextEvent.start)}
              </div>
              <div style={styles.cardTitle}>{nextEvent.subject}</div>
            </div>
          ) : (
            <div style={{ ...styles.cardSub, padding: "0.5rem 0" }}>No upcoming events</div>
          )}
          <div style={styles.sectionLabel}>upcoming</div>
          {upcomingEvents.slice(1, 4).map(event => (
            <div key={event._id} style={styles.card} onClick={() => navigate("/calendar")}>
              <div style={{ fontSize: "11px", color: "#aaa", marginBottom: "4px" }}>
                {formatTime(event.start)}
              </div>
              <div style={styles.cardTitle}>{event.subject}</div>
            </div>
          ))}
        </div>
  
        <div style={styles.column}>
          <div style={styles.colHeader}>
            <span style={styles.colTitle}>Notifications</span>
            <span style={styles.colCount}>{unreadNotifications.length} unread</span>
          </div>
          {unreadNotifications.slice(0, 4).map(n => {
            const badge = getBadgeType(n.type);
            return (
              <div key={n._id} style={styles.card} onClick={() => {
                const link = getNotificationLink(n);
                if (link) navigate(link);
              }}>
                <span style={{ ...styles.badge, ...badge.style }}>{badge.label}</span>
                <div style={styles.cardTitle}>{n.title}</div>
                <div style={styles.cardSub}>{formatAgo(n.createdAt)}</div>
              </div>
            );
          })}
          {unreadNotifications.length === 0 && (
            <div style={{ ...styles.cardSub, padding: "0.5rem 0" }}>No unread notifications</div>
          )}
  
          <div style={styles.sectionLabel}>profile</div>
          <div style={{ ...styles.card, display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{
              width: "36px", height: "36px", borderRadius: "50%",
              background: "#E6F1FB", display: "flex", alignItems: "center",
              justifyContent: "center", fontSize: "13px", fontWeight: "500",
              color: "#185FA5", flexShrink: 0
            }}>
              {getInitials(user)}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={styles.cardTitle}>
                {user ? `${user.firstName} ${user.surname}` : "Loading..."}
              </div>
              <div style={styles.cardSub}>{user?.jobTitle || "—"}</div>
            </div>
          </div>
        </div>
  
      </div>
    );
  };
  
  export default DashboardBoard;