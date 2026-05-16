import { useEffect, useState } from "react";
import { useMsal } from "@azure/msal-react";
import TopMenu from "./topMenu";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";

const CalendarPage = () => {
  const { instance, accounts } = useMsal();

  const account =
    instance.getActiveAccount() || accounts[0];

  const entraId =
    account?.idTokenClaims?.oid;

  const [events, setEvents] = useState([]);
  const [users, setUsers] = useState([]);

  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);

  const [subject, setSubject] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");

  const [search, setSearch] = useState("");
  const [selectedUsers, setSelectedUsers] = useState([]);

  const loadCalendar = async () => {
    if (!entraId) return;
  
    const res = await fetch(
      `http://localhost:5001/api/calendar/${entraId}`
    );
  
    if (!res.ok) {
      console.log("Calendar error:", await res.text());
      setLoading(false);
      return;
    }
  
    const data = await res.json();
  
    const formatted = Array.isArray(data)
      ? data.map(event => ({
          title: event.subject,
          start: event.start,
          end: event.end
        }))
      : [];
  
    setEvents(formatted);
    setLoading(false);
  };

  const loadUsers = async () => {
    const res = await fetch(
      "http://localhost:5001/api/users"
    );

    const data = await res.json();

    setUsers(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    loadCalendar();
  }, [entraId]);

  const toggleUser = (email) => {
    setSelectedUsers(prev =>
      prev.includes(email)
        ? prev.filter(x => x !== email)
        : [...prev, email]
    );
  };

  const openNewEvent = () => {
    setSubject("");
    setStart("");
    setEnd("");
    setSearch("");
    setSelectedUsers([]);
    setShowModal(true);
  };

  const createEvent = async () => {
    if (!subject || !start || !end) return;
    await fetch(
      "http://localhost:5001/api/calendar/event",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          creatorEntraId: entraId,
          subject,
          start,
          end,
          attendees: selectedUsers
        })
      }
    );
    setShowModal(false);
    await loadCalendar();
  };
  const handleDateClick = (info) => {
    setSubject("");

    setStart(`${info.dateStr}T09:00`);
    setEnd(`${info.dateStr}T10:00`);

    setSearch("");
    setSelectedUsers([]);

    setShowModal(true);
  };

  return (
    <div
      style={{
        height: "100vh",
        display: "flex",
        flexDirection: "column"
      }}
    >
      <TopMenu />

      <div style={{ padding: "1rem", flex: 1 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: "1rem"
          }}
        >
          <h2>Calendar</h2>

          <button onClick={openNewEvent}>
            + New Event
          </button>
        </div>

        {loading ? (
          <p>Loading...</p>
        ) : (
          <FullCalendar
            plugins={[
              dayGridPlugin,
              timeGridPlugin,
              interactionPlugin
            ]}
            initialView="dayGridMonth"
            height="80vh"
            events={events}
            dateClick={handleDateClick}
            headerToolbar={{
              left: "prev,next today",
              center: "title",
              right:
                "dayGridMonth,timeGridWeek,timeGridDay"
            }}
          />
        )}
      </div>

      {showModal && (
            <div
            style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 9999
            }}
            >
          
          <div
            style={{
              background: "white",
              width: "420px",
              padding: "1rem",
              borderRadius: "8px",
              maxHeight: "90vh",
              overflowY: "auto"
            }}
          >
            <h3>Create Event</h3>

            <input
              placeholder="Subject"
              value={subject}
              onChange={(e) =>
                setSubject(e.target.value)
              }
              style={{
                width: "100%",
                marginBottom: "0.5rem"
              }}
            />

            <label>Start</label>

            <input
              type="datetime-local"
              value={start}
              onChange={(e) =>
                setStart(e.target.value)
              }
              style={{
                width: "100%",
                marginBottom: "0.5rem"
              }}
            />

            <label>End</label>

            <input
              type="datetime-local"
              value={end}
              onChange={(e) =>
                setEnd(e.target.value)
              }
              style={{
                width: "100%",
                marginBottom: "0.75rem"
              }}
            />

            <input
              placeholder="Search users..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
              style={{
                width: "100%",
                marginBottom: "0.5rem"
              }}
            />

            <div
              style={{
                maxHeight: "220px",
                overflowY: "auto",
                border: "1px solid #ddd",
                padding: "0.5rem",
                marginBottom: "1rem"
              }}
            >
              {users
                .filter(u =>
                  `${u.firstName} ${u.surname}`
                    .toLowerCase()
                    .includes(search.toLowerCase())
                )
                .map(u => (
                  <label
                    key={u._id}
                    style={{
                      display: "block",
                      marginBottom: "0.4rem"
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={selectedUsers.includes(
                        u.email
                      )}
                      onChange={() =>
                        toggleUser(u.email)
                      }
                    />{" "}
                    {u.firstName} {u.surname}
                  </label>
                ))}
            </div>

            <div>
              <button onClick={createEvent}>
                Create
              </button>

              <button
                style={{ marginLeft: "0.5rem" }}
                onClick={() =>
                  setShowModal(false)
                }
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CalendarPage;