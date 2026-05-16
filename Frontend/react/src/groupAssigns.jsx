import { useEffect, useState } from "react";
import TopMenu from "./topMenu";

const GroupAssigns = () => {
  const [roles, setRoles] = useState([]);
  const [groups, setGroups] = useState([]);
  const [roleGroups, setRoleGroups] = useState([]);
  const [users, setUsers] = useState([]);
  const [field, setField] = useState("department");
  const [value, setValue] = useState("");
  const [selectedGroup, setSelectedGroup] = useState("");

  const load = async () => {
    const res = await fetch("http://localhost:5001/api/roles-groups");
    const data = await res.json();
    setRoles(data.roles || []);
    setRoleGroups(data.roleGroups || []);
  };

  const loadGroups = async () => {
    const res = await fetch("http://localhost:5001/api/groups/sync");
    const data = await res.json();
    setGroups(Array.isArray(data) ? data : []);
  };

  const loadUsers = async () => {
    const res = await fetch("http://localhost:5001/api/users");
    const data = await res.json();
    setUsers(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    load();
    loadGroups();
    loadUsers();
  }, []);

  const addRule = async () => {
    if (!value || !selectedGroup) return;
    await fetch("http://localhost:5001/api/roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role_name: `${field}:${value}` })
    });
    const rolesRes = await fetch("http://localhost:5001/api/roles-groups");
    const rolesData = await rolesRes.json();
    const matched = rolesData.roles.find(r => r.name === `${field}:${value}`);
    if (!matched) return;
    await fetch("http://localhost:5001/api/roles-groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roleId: matched._id, groupId: selectedGroup })
    });
    setValue("");
    setSelectedGroup("");
    await load();
  };

  const deleteRule = async (roleName) => {
    await fetch(`http://localhost:5001/api/roles/${roleName}`, {
      method: "DELETE"
    });
    await load();
  };

  const getGroupName = (groupId) => {
    const g = groups.find(g => String(g._id) === String(groupId));
    return g ? g.name : groupId;
  };

  const selectStyle = {
    padding: "9px 12px", borderRadius: "8px", border: "1px solid #e8eaed",
    fontSize: "14px", outline: "none", background: "#fff", cursor: "pointer"
  };

  const inputStyle = {
    padding: "9px 12px", borderRadius: "8px", border: "1px solid #e8eaed",
    fontSize: "14px", outline: "none", minWidth: "200px"
  };

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: "#f7f8fa" }}>
      <TopMenu />

      <div style={{ flex: 1, overflowY: "auto", padding: "2rem" }}>
        <div style={{ maxWidth: "900px", margin: "0 auto" }}>

          <div style={{ marginBottom: "1.5rem" }}>
            <h2 style={{ margin: 0, fontSize: "20px", fontWeight: "700", color: "#111827" }}>Group Assignment Rules</h2>
            <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#6b7280" }}>
              Automatically assign users to groups based on their onboarding details
            </p>
          </div>

          <div style={{
            background: "#fff", borderRadius: "12px", border: "1px solid #e8eaed",
            padding: "1.25rem", marginBottom: "1.5rem"
          }}>
            <div style={{ fontSize: "12px", fontWeight: "600", color: "#6b7280", marginBottom: "10px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Add New Rule
            </div>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
              <select
                value={field}
                onChange={e => { setField(e.target.value); setValue(""); }}
                style={selectStyle}
              >
                <option value="department">Department</option>
                <option value="jobTitle">Job Role</option>
                <option value="manager">Manager</option>
              </select>

              <input
                placeholder="Enter value..."
                value={value}
                onChange={e => setValue(e.target.value)}
                style={inputStyle}
              />

              <select
                value={selectedGroup}
                onChange={e => setSelectedGroup(e.target.value)}
                style={selectStyle}
              >
                <option value="">Select group...</option>
                {groups.map(g => (
                  <option key={g._id} value={g._id}>{g.name}</option>
                ))}
              </select>

              <button
                onClick={addRule}
                style={{
                  padding: "9px 20px", borderRadius: "8px", border: "none",
                  background: "#2563eb", color: "#fff", fontWeight: "600",
                  fontSize: "14px", cursor: "pointer"
                }}
              >
                Add Rule
              </button>
            </div>
          </div>

          <div style={{ background: "#fff", borderRadius: "12px", border: "1px solid #e8eaed", overflow: "hidden" }}>
            <div style={{
              display: "grid", gridTemplateColumns: "1fr 1fr 1fr 100px",
              padding: "10px 16px", background: "#f9fafb",
              borderBottom: "1px solid #e8eaed"
            }}>
              {["Field", "Value", "Group", ""].map((h, i) => (
                <span key={i} style={{ fontSize: "11px", fontWeight: "600", color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  {h}
                </span>
              ))}
            </div>

            {roles.length === 0 && (
              <div style={{ padding: "2rem", textAlign: "center", fontSize: "14px", color: "#9ca3af" }}>
                No rules yet — add one above
              </div>
            )}

            {roles.map(role => {
              const [roleField, roleValue] = role.name.split(":");
              const linked = roleGroups.filter(rg => String(rg.roleId) === String(role._id));
              return linked.map((rg, i) => (
                <div
                  key={`${role._id}-${i}`}
                  style={{
                    display: "grid", gridTemplateColumns: "1fr 1fr 1fr 100px",
                    padding: "12px 16px", borderBottom: "1px solid #f3f4f6",
                    alignItems: "center"
                  }}
                >
                  <span style={{
                    fontSize: "13px", fontWeight: "500", padding: "2px 8px",
                    borderRadius: "999px", background: "#eff6ff", color: "#1d4ed8",
                    display: "inline-block", width: "fit-content"
                  }}>
                    {roleField}
                  </span>
                  <span style={{ fontSize: "14px", color: "#111827" }}>{roleValue}</span>
                  <span style={{ fontSize: "14px", color: "#374151" }}>{getGroupName(rg.groupId)}</span>
                  <button
                    onClick={() => deleteRule(role.name)}
                    style={{
                      padding: "5px 12px", borderRadius: "6px", border: "1px solid #fecaca",
                      background: "#fef2f2", color: "#dc2626", fontWeight: "500",
                      fontSize: "12px", cursor: "pointer"
                    }}
                  >
                    Delete
                  </button>
                </div>
              ));
            })}
          </div>

        </div>
      </div>
    </div>
  );
};

export default GroupAssigns;