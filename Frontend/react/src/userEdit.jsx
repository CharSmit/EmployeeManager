const UserEdit = ({
    selectedUser,
    selectedUserDetails,
    loadingUserDetails,
    editDepartment,
    setEditDepartment,
    editJobTitle,
    setEditJobTitle,
    editManager,
    setEditManager,
    saving,
    saveResult,
    saveUser,
    removeFromGroup,
    addToGroup,
    allGroups,
    groupSearch,
    setGroupSearch,
    onClose,
    styles
  }) => {
    const currentGroupIds = new Set(
      (selectedUserDetails?.groups || []).map(g => g.id)
    );
  
    const availableGroups = allGroups.filter(g => !currentGroupIds.has(g.groupId));
    const filteredAvailableGroups = availableGroups.filter(g =>
      g.name.toLowerCase().includes(groupSearch.toLowerCase())
    );
  
    return (
      <div style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)",
        display: "flex", justifyContent: "center", alignItems: "center", zIndex: 9999
      }}>
        <div style={{
          background: "white", width: "560px", maxHeight: "90vh",
          overflowY: "auto", borderRadius: "12px", padding: "1.5rem"
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            
            <h3 style={{ margin: 0 }}>{selectedUser.firstName} {selectedUser.surname}</h3>
            <button onClick={onClose}>Close</button>
          </div>
  
          {loadingUserDetails ? (
            <p>Loading...</p>
          ) : (
            <>
              <div style={styles.sectionLabel}>details</div>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginBottom: "1rem" }}>
                <label style={{ fontSize: "12px", color: "#666" }}>Department</label>
                <input
                  value={editDepartment}
                  onChange={e => setEditDepartment(e.target.value)}
                  style={{ padding: "6px 10px", borderRadius: "6px", border: "0.5px solid #ddd", fontSize: "13px" }}
                />
                <label style={{ fontSize: "12px", color: "#666" }}>Job Title</label>
                <input
                  value={editJobTitle}
                  onChange={e => setEditJobTitle(e.target.value)}
                  style={{ padding: "6px 10px", borderRadius: "6px", border: "0.5px solid #ddd", fontSize: "13px" }}
                />
                <label style={{ fontSize: "12px", color: "#666" }}>Manager</label>
                <input
                  value={editManager}
                  onChange={e => setEditManager(e.target.value)}
                  style={{ padding: "6px 10px", borderRadius: "6px", border: "0.5px solid #ddd", fontSize: "13px" }}
                />
                <button
                  onClick={saveUser}
                  disabled={saving}
                  style={{ marginTop: "0.25rem", alignSelf: "flex-start" }}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
                {saveResult === "success" && <span style={{ fontSize: "12px", color: "#3B6D11" }}>Saved successfully</span>}

                {saveResult === "error" && <span style={{ fontSize: "12px", color: "#A32D2D" }}>Failed to save</span>}
              </div>
  
              <div style={styles.sectionLabel}>current groups</div>
              {(selectedUserDetails?.groups || []).length === 0 && (
                <div style={{ ...styles.cardSub, marginBottom: "0.75rem" }}>No groups</div>
              )}
              {(selectedUserDetails?.groups || []).map(g => (

                <div key={g.id} style={{ ...styles.card, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={styles.cardTitle}>{g.displayName}</span>
                  <button
                    onClick={() => removeFromGroup(g.id)}

                    style={{ fontSize: "11px", color: "#A32D2D", background: "none", border: "none", cursor: "pointer" }}
                  >
                    Remove
                  </button>
                </div>
              ))}
  
              <div style={{ ...styles.sectionLabel, marginTop: "1rem" }}>add to group</div>
              <input
                placeholder="Search groups..."
                value={groupSearch}
                onChange={e => setGroupSearch(e.target.value)}
                style={{ width: "100%", marginBottom: "0.5rem", padding: "6px 10px", borderRadius: "6px", border: "0.5px solid #ddd", fontSize: "13px" }}
              />
              <div style={{ maxHeight: "180px", overflowY: "auto" }}>
                {filteredAvailableGroups.map(g => (
                  <div key={g._id} style={{ ...styles.card, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span style={styles.cardTitle}>{g.name}</span>
                    <button
                      onClick={() => addToGroup(g._id)}
                      style={{ fontSize: "11px", color: "#185FA5", background: "none", border: "none", cursor: "pointer" }}
                    >
                      Add
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    );
  };
  
  export default UserEdit;