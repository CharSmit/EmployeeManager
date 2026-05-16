const UserManagement = ({ allUsers, userSearch, setUserSearch, openUserModal, getInitials, styles }) => {
    const filteredUsers = allUsers.filter(u =>
      `${u.firstName} ${u.surname}`.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email?.toLowerCase().includes(userSearch.toLowerCase())
    );
  
    return (
      <div style={{ padding: "0 1rem 1rem" }}>
        <div style={{ ...styles.column }}>
          <div style={styles.colHeader}>
            <span style={styles.colTitle}>User Management</span>
            <span style={styles.colCount}>{allUsers.length} users</span>
          </div>
          <input
            placeholder="Search users by name or email..."
            value={userSearch}
            onChange={e => setUserSearch(e.target.value)}
            style={{ width: "100%", marginBottom: "0.75rem", padding: "6px 10px", borderRadius: "6px", border: "0.5px solid #ddd", fontSize: "13px" }}
          />
          <div style={{ maxHeight: "220px", overflowY: "auto" }}>
            {filteredUsers.map(u => (
              <div
                key={u._id}
                style={{ ...styles.card, display: "flex", alignItems: "center", gap: "10px" }}
                onClick={() => openUserModal(u)}
              >
                <div style={{
                  width: "32px", height: "32px", borderRadius: "50%",
                  background: "#E6F1FB", display: "flex", alignItems: "center",
                  justifyContent: "center", fontSize: "12px", fontWeight: "500",
                  color: "#185FA5", flexShrink: 0
                }}>
                  {getInitials(u)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={styles.cardTitle}>{u.firstName} {u.surname}</div>
                  <div style={styles.cardSub}>{u.jobTitle || u.department || u.email}</div>
                </div>
                <span style={{ fontSize: "11px", color: "#185FA5" }}>Edit</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };
  
  export default UserManagement;