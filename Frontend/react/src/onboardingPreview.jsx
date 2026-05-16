import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import TopMenu from "./topMenu";

const OnboardingPreview = () => {
  const { ticketId } = useParams();
  const navigate = useNavigate();

  const [autoGroups, setAutoGroups] = useState([]);
  const [otherGroups, setOtherGroups] = useState([]);
  const [selectedExtra, setSelectedExtra] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [result, setResult] = useState(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch(`http://localhost:5001/api/onboarding/${ticketId}/group-preview`)
      .then(res => res.json())
      .then(data => {
        setAutoGroups(data.autoGroups || []);
        setOtherGroups(data.otherGroups || []);
      })
      .finally(() => setLoading(false));
  }, [ticketId]);

  const toggleExtra = (id) => {
    setSelectedExtra(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const confirm = async () => {
    setCreating(true);
    setResult(null);

    try {
      const createRes = await fetch(
        `http://localhost:5001/api/onboarding/${ticketId}/create-entra-user`,
        { method: "POST" }
      );
      const createData = await createRes.json();

      if (!createRes.ok) throw new Error(createData.error || "Failed to create user");
      if (createData.userExists) {
        setResult({ type: "info", message: "User already exists in Entra ID." });
        setCreating(false);
        return;
      }

      const allGroupIds = [
        ...autoGroups.map(g => g._id),
        ...selectedExtra
      ];

      await Promise.all(
        allGroupIds.map(groupId =>
          fetch(`http://localhost:5001/api/groups/${groupId}/add-member`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ entraUserId: createData.entraId })
          })
        )
      );

      setResult({
        type: "success",
        message: `User created. Temporary password: ${createData.password}`
      });
    } catch (err) {
      setResult({ type: "error", message: err.message });
    } finally {
      setCreating(false);
    }
  };

  if (loading) return <div><TopMenu /><p style={{ padding: "1rem" }}>Loading...</p></div>;

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
      <TopMenu />

      <div style={{ padding: "1rem", maxWidth: "700px" }}>
        <button onClick={() => navigate(-1)} style={{ marginBottom: "1rem" }}>← Back</button>
        <h2>Group Assignment Preview</h2>

        <h3>Automatically Assigned Groups</h3>
        {autoGroups.length === 0 ? (
          <p style={{ color: "#666" }}>No automatic rules matched.</p>
        ) : (
          autoGroups.map(g => (
            <div
              key={g._id}
              style={{
                padding: "0.5rem",
                marginBottom: "0.25rem",
                background: "#e6fffa",
                borderRadius: "4px"
              }}
            >
              {g.name}
            </div>
          ))
        )}

        <h3 style={{ marginTop: "1.5rem" }}>Additional Groups</h3>
        <input
          placeholder="Search groups..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ width: "100%", marginBottom: "0.5rem" }}
        />
        <div style={{ maxHeight: "250px", overflowY: "auto", border: "1px solid #ddd", padding: "0.5rem", borderRadius: "4px" }}>
          {otherGroups
            .filter(g => g.name.toLowerCase().includes(search.toLowerCase()))
            .map(g => (
              <label key={g._id} style={{ display: "block", marginBottom: "0.4rem" }}>
                <input
                  type="checkbox"
                  checked={selectedExtra.includes(g._id)}
                  onChange={() => toggleExtra(g._id)}
                />{" "}
                {g.name}
              </label>
            ))}
        </div>

        <div style={{ marginTop: "1.5rem" }}>
          <button
            onClick={confirm}
            disabled={creating || result?.type === "success"}
          >
            {creating ? "Creating..." : result?.type === "success" ? "Done" : "Create Account & Add to Groups"}
          </button>
        </div>

        {result && (
          <div
            style={{
              marginTop: "1rem",
              padding: "0.75rem",
              borderRadius: "4px",
              background:
                result.type === "success" ? "#e6fffa" :
                result.type === "error" ? "#ffe6e6" : "#eef"
            }}
          >
            {result.message}
          </div>
        )}
      </div>
    </div>
  );
};

export default OnboardingPreview;