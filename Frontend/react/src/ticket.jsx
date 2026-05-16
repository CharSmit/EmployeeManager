import { useEffect, useState } from "react";
import { useMsal } from "@azure/msal-react";
import TopMenu from "./topMenu";
import socket from "./socket";
import { useNavigate, useParams } from "react-router-dom";

const Tickets = () => {
  const { instance, accounts } = useMsal();
  const account = instance.getActiveAccount() || accounts[0];
  const entraId = account?.idTokenClaims?.oid;
  const navigate = useNavigate();
  const { ticketId: ticketIdParam } = useParams();
  const [tickets, setTickets] = useState([]);
  const [activeTicket, setActiveTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(true);
  const [commentText, setCommentText] = useState("");
  const [sendingComment, setSendingComment] = useState(false);
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [ticketType, setTicketType] = useState("SUPPORT");
  const [ticketBody, setTicketBody] = useState("");
  const [supportType, setSupportType] = useState("");
  const [onboardedName, setOnboardedName] = useState("");
  const [onboardedEmail, setOnboardedEmail] = useState("");
  const [onboardedPhone, setOnboardedPhone] = useState("");
  const [onboardedDepartment, setOnboardedDepartment] = useState("");
  const [onboardedManager, setOnboardedManager] = useState("");
  const [onboardedRole, setOnboardedRole] = useState("");
  const [creatingUser, setCreatingUser] = useState(false);
  const [createUserResult, setCreateUserResult] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    if (!entraId) return;
    fetch(`http://localhost:5001/api/ticket/${entraId}`)
      .then(res => (res.ok ? res.json() : []))
      .then(data => setTickets(Array.isArray(data) ? data : []))
      .finally(() => setLoadingTickets(false));

    fetch(`http://localhost:5001/api/admin/check/${entraId}`)
      .then(res => res.json())
      .then(d => setIsAdmin(d.isAdmin))
      .catch(() => setIsAdmin(false));

    fetch(`http://localhost:5001/api/users`)
      .then(res => res.json())
      .then(data => {
        const found = Array.isArray(data) ? data.find(u => u.entraId === entraId) : null;
        setCurrentUser(found || null);
      });
  }, [entraId]);

  useEffect(() => {
    if (!ticketIdParam || !tickets.length) return;
    const found = tickets.find(t => t._id === ticketIdParam);
    if (found) setActiveTicket(found);
  }, [ticketIdParam, tickets]);

  useEffect(() => {
    if (!activeTicket?._id) return;
    fetch(`http://localhost:5001/api/tickets/${activeTicket._id}`)
      .then(res => (res.ok ? res.json() : {}))
      .then(data => {
        setActiveTicket(prev => ({ ...(prev || {}), ...data }));
        setComments(Array.isArray(data.comments) ? data.comments : []);
        setCreateUserResult(null);
      });
  }, [activeTicket?._id]);

  const createTicket = async () => {
    const payload = {
      entraId,
      ticketType,
      ...(ticketType === "SUPPORT"
        ? { ticketBody, supportType }
        : {
            onboardedName,
            onboardedEmail,
            onboardedPhone,
            onboardedDepartment,
            onboardedManager,
            onboardedRole
          })
    };
    await fetch("http://localhost:5001/api/ticket", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    setShowNewTicket(false);
    setTicketBody("");
    setSupportType("");
    setOnboardedName("");
    setOnboardedEmail("");
    setOnboardedPhone("");
    setOnboardedDepartment("");
    setOnboardedManager("");
    setOnboardedRole("");
    const res = await fetch(`http://localhost:5001/api/ticket/${entraId}`);
    setTickets(res.ok ? await res.json() : []);
  };

  const sendComment = async () => {
    if (!commentText.trim() || !activeTicket || sendingComment) return;
    setSendingComment(true);
    await fetch("http://localhost:5001/api/ticket-comment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ticketId: activeTicket._id,
        senderEntraId: entraId,
        message: commentText.trim()
      })
    });
    setCommentText("");
    const res = await fetch(`http://localhost:5001/api/tickets/${activeTicket._id}`);
    if (res.ok) {
      const data = await res.json();
      setComments(Array.isArray(data.comments) ? data.comments : []);
    }
    setSendingComment(false);
  };

  const createEntraUser = async () => {
    if (!activeTicket?._id || creatingUser || createUserResult?.type === "success") return;
    setCreatingUser(true);
    setCreateUserResult(null);
    try {
      const res = await fetch(
        `http://localhost:5001/api/onboarding/${activeTicket._id}/create-entra-user`,
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create user");
      if (data.userExists) {
        setCreateUserResult({ type: "info", message: "User already exists in Entra ID." });
      } else {
        setCreateUserResult({
          type: "success",
          message: `User created successfully. Temporary password: ${data.password}`
        });
      }
    } catch (err) {
      setCreateUserResult({ type: "error", message: err.message });
    } finally {
      setCreatingUser(false);
    }
  };

  const updateTicket = async (priority, status) => {
    await fetch(`http://localhost:5001/api/tickets/${activeTicket._id}/update`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ priority, status })
    });
    setActiveTicket(prev => ({ ...prev, priority, status }));
    setTickets(prev => prev.map(t =>
      t._id === activeTicket._id ? { ...t, priority, status } : t
    ));
  };

  useEffect(() => {
    if (activeTicket?._id) {
      socket.emit("joinTicketRoom", activeTicket._id);
      return () => {
        socket.emit("leaveTicketRoom", activeTicket._id);
      };
    }
  }, [activeTicket?._id]);

  useEffect(() => {
    const handler = (comment) => {
      setComments(prev => {
        if (prev.some(c => c._id === comment._id)) return prev;
        return [...prev, comment];
      });
    };
    socket.on("newComment", handler);
    return () => socket.off("newComment", handler);
  }, []);

  const sortedTickets = [
    ...tickets.filter(t => t.priority && t.status !== "CLOSED"),
    ...tickets.filter(t => !t.priority && t.status !== "CLOSED"),
    ...tickets.filter(t => t.status === "CLOSED")
  ];

  const formatDate = (dateStr) =>
    new Date(dateStr).toLocaleString("en-GB", {
      day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit"
    });

  const inputStyle = {
    width: "100%", padding: "9px 12px", borderRadius: "8px",
    border: "1px solid #e8eaed", fontSize: "14px", outline: "none",
    marginBottom: "10px", boxSizing: "border-box"
  };

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: "#f7f8fa" }}>
      <TopMenu />
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>

        <div style={{
          width: "300px", background: "#fff", borderRight: "1px solid #e8eaed",
          display: "flex", flexDirection: "column", flexShrink: 0
        }}>
          <div style={{ padding: "1rem", borderBottom: "1px solid #e8eaed" }}>
            <button
              onClick={() => setShowNewTicket(true)}
              style={{
                width: "100%", padding: "10px", borderRadius: "8px",
                background: "#2563eb", color: "#fff", border: "none",
                fontWeight: "600", fontSize: "14px", cursor: "pointer"
              }}
            >
              + New Ticket
            </button>
          </div>
          <div style={{ padding: "0.75rem 1rem 0.5rem" }}>
            <span style={{ fontSize: "11px", fontWeight: "600", color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Tickets
            </span>
          </div>
          <div style={{ overflowY: "auto", flex: 1, padding: "0 0.5rem 0.5rem" }}>
            {loadingTickets && <p style={{ padding: "0.5rem", fontSize: "13px", color: "#9ca3af" }}>Loading…</p>}
            {sortedTickets.map(ticket => (
              <div
                key={ticket._id}
                onClick={() => setActiveTicket(ticket)}
                style={{
                  padding: "10px 12px", borderRadius: "8px", cursor: "pointer",
                  marginBottom: "2px", opacity: ticket.status === "CLOSED" ? 0.5 : 1,
                  background: ticket.status === "CLOSED"
                    ? "#f9fafb"
                    : ticket.priority
                    ? activeTicket?._id === ticket._id ? "#fff7ed" : "#fffbf5"
                    : activeTicket?._id === ticket._id ? "#eff6ff" : "transparent",
                  borderLeft: ticket.priority && ticket.status !== "CLOSED"
                    ? "3px solid #ef4444" : "3px solid transparent",
                  transition: "background 0.1s"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "3px" }}>
                  <span style={{ fontSize: "13px", fontWeight: "600", color: ticket.status === "CLOSED" ? "#9ca3af" : "#111827" }}>
                    {ticket.ticketType}
                  </span>
                  {ticket.priority && ticket.status !== "CLOSED" && (
                    <span style={{ fontSize: "10px", fontWeight: "600", background: "#fee2e2", color: "#dc2626", borderRadius: "999px", padding: "1px 6px" }}>
                      Priority
                    </span>
                  )}
                  {ticket.status === "CLOSED" && (
                    <span style={{ fontSize: "10px", fontWeight: "600", background: "#f3f4f6", color: "#9ca3af", borderRadius: "999px", padding: "1px 6px" }}>
                      Closed
                    </span>
                  )}
                </div>
                <div style={{ fontSize: "12px", color: "#6b7280" }}>
                  {ticket.details?.ticketBody?.slice(0, 40) || "Onboarding request"}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          {!activeTicket ? (
            <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#9ca3af", fontSize: "14px" }}>
              Select a ticket to view details
            </div>
          ) : (
            <>
              <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid #e8eaed", background: "#fff" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "1rem" }}>
                  <span style={{
                    fontSize: "11px", fontWeight: "600", padding: "3px 10px",
                    borderRadius: "999px",
                    background: activeTicket.ticketType === "ONBOARDING" ? "#eff6ff" : "#fffbeb",
                    color: activeTicket.ticketType === "ONBOARDING" ? "#1d4ed8" : "#b45309"
                  }}>
                    {activeTicket.ticketType}
                  </span>
                  {activeTicket.priority && activeTicket.status !== "CLOSED" && (
                    <span style={{ fontSize: "11px", fontWeight: "600", padding: "3px 10px", borderRadius: "999px", background: "#fee2e2", color: "#dc2626" }}>
                      Priority
                    </span>
                  )}
                  {activeTicket.status === "CLOSED" && (
                    <span style={{ fontSize: "11px", fontWeight: "600", padding: "3px 10px", borderRadius: "999px", background: "#f0fdf4", color: "#15803d" }}>
                      Closed
                    </span>
                  )}
                </div>

                {activeTicket.ticketType === "SUPPORT" && (
                  <div style={{ background: "#f7f8fa", borderRadius: "8px", padding: "1rem", marginBottom: "1rem" }}>
                    <div style={{ fontSize: "12px", fontWeight: "600", color: "#6b7280", marginBottom: "4px" }}>Support Type</div>
                    <div style={{ fontSize: "14px", color: "#111827", marginBottom: "10px" }}>{activeTicket.details?.supportType}</div>
                    <div style={{ fontSize: "12px", fontWeight: "600", color: "#6b7280", marginBottom: "4px" }}>Description</div>
                    <div style={{ fontSize: "14px", color: "#111827" }}>{activeTicket.details?.ticketBody}</div>
                  </div>
                )}

                {activeTicket.ticketType === "ONBOARDING" && (
                  <div style={{ background: "#f7f8fa", borderRadius: "8px", padding: "1rem", marginBottom: "1rem" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "120px 1fr", rowGap: "8px" }}>
                      {[
                        ["Name", activeTicket.details?.onboardedName],
                        ["Email", activeTicket.details?.onboardedEmail],
                        ["Phone", activeTicket.details?.onboardedPhone],
                        ["Department", activeTicket.details?.onboardedDepartment],
                        ["Manager", activeTicket.details?.onboardedManager],
                        ["Role", activeTicket.details?.onboardedRole]
                      ].map(([label, value]) => (
                        <>
                          <span style={{ fontSize: "12px", fontWeight: "600", color: "#6b7280" }}>{label}</span>
                          <span style={{ fontSize: "13px", color: "#111827" }}>{value}</span>
                        </>
                      ))}
                    </div>

                    {isAdmin && (
                      <div style={{ marginTop: "1rem" }}>
                        <button
                          onClick={() => navigate(`/onboarding-preview/${activeTicket._id}`)}
                          style={{
                            padding: "8px 16px", borderRadius: "8px", border: "none",
                            background: "#2563eb", color: "#fff", fontWeight: "600",
                            fontSize: "13px", cursor: "pointer"
                          }}
                        >
                          Create Entra User
                        </button>
                      </div>
                    )}

                    {createUserResult && (
                      <div style={{
                        marginTop: "0.75rem", padding: "10px 12px", borderRadius: "8px", fontSize: "13px",
                        background: createUserResult.type === "success" ? "#f0fdf4" : createUserResult.type === "error" ? "#fef2f2" : "#eff6ff",
                        color: createUserResult.type === "success" ? "#15803d" : createUserResult.type === "error" ? "#dc2626" : "#1d4ed8",
                        border: `1px solid ${createUserResult.type === "success" ? "#bbf7d0" : createUserResult.type === "error" ? "#fecaca" : "#bfdbfe"}`
                      }}>
                        {createUserResult.message}
                      </div>
                    )}
                  </div>
                )}

                {isAdmin && (
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      onClick={() => updateTicket(!activeTicket.priority, activeTicket.status || "OPEN")}
                      style={{
                        padding: "7px 14px", borderRadius: "8px", fontSize: "13px", fontWeight: "500",
                        cursor: "pointer", border: "1px solid",
                        background: activeTicket.priority ? "#fee2e2" : "#f9fafb",
                        color: activeTicket.priority ? "#dc2626" : "#374151",
                        borderColor: activeTicket.priority ? "#fecaca" : "#e5e7eb"
                      }}
                    >
                      {activeTicket.priority ? "Remove Priority" : "Mark Priority"}
                    </button>
                    <button
                      onClick={() => updateTicket(activeTicket.priority || false, activeTicket.status === "CLOSED" ? "OPEN" : "CLOSED")}
                      style={{
                        padding: "7px 14px", borderRadius: "8px", fontSize: "13px", fontWeight: "500",
                        cursor: "pointer", border: "1px solid",
                        background: activeTicket.status === "CLOSED" ? "#f0fdf4" : "#f9fafb",
                        color: activeTicket.status === "CLOSED" ? "#15803d" : "#374151",
                        borderColor: activeTicket.status === "CLOSED" ? "#bbf7d0" : "#e5e7eb"
                      }}
                    >
                      {activeTicket.status === "CLOSED" ? "Reopen Ticket" : "Close Ticket"}
                    </button>
                  </div>
                )}
              </div>

              <div style={{ flex: 1, padding: "1.25rem 1.5rem", overflowY: "auto", display: "flex", flexDirection: "column", gap: "4px" }}>
                {comments.map(comment => {
                  const isMe = String(comment.senderId?._id) === String(currentUser?._id);
                  return (
                    <div
                      key={comment._id}
                      style={{
                        display: "flex", flexDirection: "column",
                        alignItems: isMe ? "flex-end" : "flex-start",
                        marginBottom: "8px"
                      }}
                    >
                      <div style={{ fontSize: "11px", color: "#9ca3af", marginBottom: "3px" }}>
                        {comment.senderId?.firstName || "User"} · {formatDate(comment.sentAt)}
                      </div>
                      <div style={{
                        background: isMe ? "#2563eb" : "#fff",
                        color: isMe ? "#fff" : "#111827",
                        border: isMe ? "none" : "1px solid #e8eaed",
                        borderRadius: isMe ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                        padding: "10px 14px",
                        maxWidth: "60%",
                        fontSize: "14px",
                        lineHeight: "1.5",
                        boxShadow: isMe ? "none" : "0 1px 2px rgba(0,0,0,0.05)"
                      }}>
                        {comment.message}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{
                display: "flex", alignItems: "center", gap: "10px",
                padding: "1rem 1.5rem", borderTop: "1px solid #e8eaed", background: "#fff"
              }}>
                <input
                  value={commentText}
                  onChange={e => setCommentText(e.target.value)}
                  placeholder="Write a comment…"
                  onKeyDown={e => e.key === "Enter" && sendComment()}
                  disabled={sendingComment}
                  style={{
                    flex: 1, padding: "10px 14px", borderRadius: "24px",
                    border: "1px solid #e8eaed", fontSize: "14px",
                    background: "#f7f8fa", outline: "none"
                  }}
                />
                <button
                  onClick={sendComment}
                  disabled={sendingComment || !commentText.trim()}
                  style={{
                    padding: "10px 20px", borderRadius: "24px",
                    background: "#2563eb", color: "#fff", border: "none",
                    fontWeight: "600", fontSize: "14px", cursor: "pointer",
                    flexShrink: 0, opacity: sendingComment || !commentText.trim() ? 0.5 : 1
                  }}
                >
                  {sendingComment ? "Sending…" : "Send"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {showNewTicket && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)",
          display: "flex", justifyContent: "center", alignItems: "center", zIndex: 9999
        }}>
          <div style={{
            background: "#fff", width: "440px", borderRadius: "16px",
            boxShadow: "0 20px 60px rgba(0,0,0,0.15)", overflow: "hidden",
            maxHeight: "90vh", overflowY: "auto"
          }}>
            <div style={{
              padding: "1.25rem 1.5rem", borderBottom: "1px solid #e8eaed",
              display: "flex", justifyContent: "space-between", alignItems: "center"
            }}>
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "600", color: "#111827" }}>New Ticket</h3>
              <button
                onClick={() => setShowNewTicket(false)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: "18px", color: "#9ca3af", padding: 0 }}
              >
                ✕
              </button>
            </div>
            <div style={{ padding: "1.25rem 1.5rem" }}>
              <label style={{ fontSize: "12px", fontWeight: "600", color: "#6b7280", display: "block", marginBottom: "6px" }}>
                Ticket Type
              </label>
              <select
                value={ticketType}
                onChange={e => setTicketType(e.target.value)}
                style={{ ...inputStyle }}
              >
                <option value="SUPPORT">Support</option>
                <option value="ONBOARDING">Onboarding</option>
              </select>

              {ticketType === "SUPPORT" && (
                <>
                  <label style={{ fontSize: "12px", fontWeight: "600", color: "#6b7280", display: "block", marginBottom: "6px" }}>Support Type</label>
                  <input placeholder="e.g. Hardware, Software..." value={supportType} onChange={e => setSupportType(e.target.value)} style={inputStyle} />
                  <label style={{ fontSize: "12px", fontWeight: "600", color: "#6b7280", display: "block", marginBottom: "6px" }}>Description</label>
                  <textarea
                    placeholder="Describe the issue..."
                    value={ticketBody}
                    onChange={e => setTicketBody(e.target.value)}
                    style={{ ...inputStyle, minHeight: "100px", resize: "vertical" }}
                  />
                </>
              )}

              {ticketType === "ONBOARDING" && (
                <>
                  {[
                    ["Full name", onboardedName, setOnboardedName],
                    ["Email", onboardedEmail, setOnboardedEmail],
                    ["Phone", onboardedPhone, setOnboardedPhone],
                    ["Department", onboardedDepartment, setOnboardedDepartment],
                    ["Manager", onboardedManager, setOnboardedManager],
                    ["Role", onboardedRole, setOnboardedRole]
                  ].map(([label, value, setter]) => (
                    <div key={label}>
                      <label style={{ fontSize: "12px", fontWeight: "600", color: "#6b7280", display: "block", marginBottom: "6px" }}>{label}</label>
                      <input placeholder={label} value={value} onChange={e => setter(e.target.value)} style={inputStyle} />
                    </div>
                  ))}
                </>
              )}

              <div style={{ display: "flex", gap: "8px", paddingTop: "4px" }}>
                <button
                  onClick={createTicket}
                  style={{
                    flex: 1, padding: "10px", borderRadius: "8px",
                    background: "#2563eb", color: "#fff", border: "none",
                    fontWeight: "600", fontSize: "14px", cursor: "pointer"
                  }}
                >
                  Create
                </button>
                <button
                  onClick={() => setShowNewTicket(false)}
                  style={{
                    flex: 1, padding: "10px", borderRadius: "8px",
                    background: "#f3f4f6", color: "#374151", border: "none",
                    fontWeight: "600", fontSize: "14px", cursor: "pointer"
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tickets;