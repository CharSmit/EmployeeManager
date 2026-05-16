require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const generator = require("generate-password");
const http = require("http");
const {Server} = require("socket.io");
const { Vonage } = require("@vonage/server-sdk");

const { Channels } = require('@vonage/messages');

const vonage = new Vonage({
  apiKey: process.env.VONAGE_API_KEY,
  apiSecret: process.env.VONAGE_API_SECRET
});
const app = express();

app.use(express.json());
app.use(cors({
  origin: ["http://127.0.0.1:5500", "http://localhost:5173"],
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});

mongoose.connect(process.env.MONGO_URI, {
  dbName: "Project"
})
.then(() => console.log("MongoDB connected"))
.catch(err => console.error(err));

const UserSchema = new mongoose.Schema({
  firstName: String,
  surname: String,
  email: { type: String, unique: true },
  phoneNumber: String,
  entraId: String,
  jobType: String,
  department: String,
  manager: String,
  jobTitle: String
}, { timestamps: true });

const User = mongoose.model("User", UserSchema);


const ChatSchema = new mongoose.Schema({
  chatName: String
}, { timestamps: true });

const Chat = mongoose.model("Chat", ChatSchema);

const UserChatSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  chatId: { type: mongoose.Schema.Types.ObjectId, ref: "Chat" }
});

const UserChat = mongoose.model("UserChat", UserChatSchema);

const MessageSchema = new mongoose.Schema({
  chatId: { type: mongoose.Schema.Types.ObjectId, ref: "Chat" },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  text: String,
  readBy: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    readAt: Date
  }],
  sentAt: { type: Date, default: Date.now }
 });
const Message = mongoose.model("Message", MessageSchema);

const TicketSchema = new mongoose.Schema({
  ticketType: { type: String, enum: ["ONBOARDING", "SUPPORT"] },
  creatorId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  priority: { type: Boolean, default: false },
  status: { type: String, enum: ["OPEN", "CLOSED"], default: "OPEN" },
  date: { type: Date }

}, { timestamps: true });

const Ticket = mongoose.model("Ticket", TicketSchema);

const OnboardingTicketSchema = new mongoose.Schema({
  ticketId: { type: mongoose.Schema.Types.ObjectId, ref: "Ticket" },
  onboardedName: String,
  onboardedEmail: String,
  onboardedPhone: String, 
  onboardedDepartment: String,
  onboardedManager: String,
  onboardedRole: String,
  
});

const OnboardingTicket = mongoose.model("OnboardingTicket", OnboardingTicketSchema);

const SupportTicketSchema = new mongoose.Schema({
  ticketId: { type: mongoose.Schema.Types.ObjectId, ref: "Ticket" },
  ticketBody: String,
  supportType: String
});
const CalendarEventSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  subject: String,
  start: Date,
  end: Date,
  attendees: [String]
}, { timestamps: true });

const CalendarEvent = mongoose.model("CalendarEvent", CalendarEventSchema);

const SupportTicket = mongoose.model("SupportTicket", SupportTicketSchema);

const TicketMemberSchema = new mongoose.Schema({
  ticketId: { type: mongoose.Schema.Types.ObjectId, ref: "Ticket" },
  memberId: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
});

const TicketMember = mongoose.model("TicketMember", TicketMemberSchema);

const TicketCommentSchema = new mongoose.Schema({
  ticketId: { type: mongoose.Schema.Types.ObjectId, ref: "Ticket" },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  message: String,
  sentAt: { type: Date, default: Date.now }
});

const TicketComment = mongoose.model("TicketComment", TicketCommentSchema);

const TicketReplySchema = new mongoose.Schema({
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  originalMessageId: { type: mongoose.Schema.Types.ObjectId, ref: "TicketComment" }
});

const TicketReply = mongoose.model("TicketReply", TicketReplySchema);

const RoleSchema = new mongoose.Schema({
  name: { type: String, unique: true }
});

const GroupSchema = new mongoose.Schema({
  groupId: String,
  name: String
});

const RoleGroupSchema = new mongoose.Schema({
  roleId: { type: mongoose.Schema.Types.ObjectId, ref: "Role" },
  groupId: { type: mongoose.Schema.Types.ObjectId, ref: "Group" }
});


const Role = mongoose.model("Role", RoleSchema);
const Group = mongoose.model("Group", GroupSchema);
const RoleGroup = mongoose.model("RoleGroup", RoleGroupSchema);
const NotificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  type: {
    type: String,
    enum: [
      "CHAT_ADDED",
      "NEW_MESSAGE",
      "TICKET_ADDED",
      "NEW_COMMENT",
      "ACCOUNT_CREATED",
      "EVENT_ADDED"
    ]
  },
  title: String,
  body: String,
  relatedId: mongoose.Schema.Types.ObjectId, 

  isRead: { type: Boolean, default: false }

}, { timestamps: true });
const Notification = mongoose.model("Notification", NotificationSchema);


const clientId = process.env.CLIENT_ID;
const clientSecret = process.env.CLIENT_SECRET;
const tenantId = process.env.TENANT_ID;
const verifiedEmails = (process.env.VERIFIED_EMAILS || "").split(",").map(e => e.trim().toLowerCase());

seedUSers()
// Function that pulls every single user from the tenant and compares it 
// with the exitsting users in the database, if any new ones are found add hem to the database.
async function seedUSers() {
  const graphUsers = await fetchAllGraphUsers();
  const dbUsers = await User.find({}, "email entraId");
  const dbEmails = new Set(dbUsers.map(u => u.email.toLowerCase()));
  const dbEntraIds = new Set(dbUsers.map(u => u.entraId).filter(Boolean));

  let newUsers = [];
  // iterates through every user retrieved.
  // checks to see if the data is populated.
  // if it is compare it with every email in the database, add if it is not found
  graphUsers.forEach(g => {
    const email = (g.mail || g.userPrincipalName || "").toLowerCase();
    if (!email) return;
    if (dbEntraIds.has(g.id)) return;
    if (!g.givenName && !g.surname) return;
    if (!dbEmails.has(email)) {
      newUsers.push({
        firstName: g.givenName || "",
        surname: g.surname || "",
        email,
        phoneNumber: g.mobilePhone || "",
        entraId: g.id,
        jobType: "",
        department: g.department || "",
        jobTitle: g.jobTitle || "",
      });
    }
  });

  console.log("Graph users found:", graphUsers.length);
  console.log("New users to insert:", newUsers.length);

  if (newUsers.length > 0) {
    await User.insertMany(newUsers);
  }
}

// Function to retrieve every user in the tenant, through a GET request to the Graph API
async function fetchAllGraphUsers(){
  const token = await getAccessToken();
  const res = await fetch("https://graph.microsoft.com/v1.0/users?$select=id,displayName,givenName,surname,mail,userPrincipalName,jobTitle,department", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`
    }

  });

  const data = await res.json();
  console.log(data);
  return data.value || [];

}

// Returns the data of a user based off of their entra id
async function getUserObjectIdByEntraId(entraId) {
  if (!entraId) return null;

  const user = await User.findOne({entraId}, {_id: 1});
  return user ? user._id:null;
}
// function makes a POST call to the Graph API to create a user
async function createUserGraph(userData) {
  const token = await getAccessToken();
  const response = await fetch("https://graph.microsoft.com/v1.0/users", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(userData)
  });
  
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Graph API error: ${response.status} - ${errorText}`);
  }
  
  return response.json();
}

// function to create a notifification entry in the table
async function createNotification(userId, type, title, body, relatedId = null) {
  const notification = await Notification.create({
    userId,
    type,
    title,
    body,
    relatedId
  });

  const user = await User.findById(userId).select("entraId");
  if (user?.entraId) {
    io.to(`user_${user.entraId}`).emit("notification", notification);
  }

  return notification;
}

// function used to retrieve a bearer token from the Graph API.
// a bearer token is used to authenticate a request, so is required for every Graph API call
async function getAccessToken() {
  const url = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`;
  const params = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    scope: "https://graph.microsoft.com/.default",
    grant_type: "client_credentials"
  });

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params
  });

  const data = await res.json();
  return data.access_token;
}

async function verifyToken(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing token" });
  }

  const token = header.split(" ")[1];
  const payload = JSON.parse(
    Buffer.from(token.split(".")[1], "base64").toString()
  );
  const email =
    payload.preferred_username ||
    payload.upn ||
    payload.email;

  if (!email) {
    return res.status(401).json({ error: "Invalid token payload" });
  }
  if (!verifiedEmails.includes(email.toLowerCase())) {
    return res.status(403).json({ error: "Unauthorized email" });
  }

  req.user = payload;
  next();
}


async function getGroupsForRole(roleName) {
  const role = await Role.findOne({ name: roleName.trim() });
  if (!role) return [];

  const links = await RoleGroup.find({ roleId: role._id }).populate("groupId");
  return links.map(l => ({
    group_id: l.groupId.groupId,
    group_name: l.groupId.name
  }));
}


// API endpoint that edits or creates a new role instance in the API
app.post("/api/roles", async (req, res) => {
  await Role.updateOne(
    { name: req.body.role_name },
    { name: req.body.role_name },
    { upsert: true }
  );
  res.json({ success: true });
});

// endpoint that deletes a role instance according to a submitted name
app.delete("/api/roles/:roleName", async (req, res) => {
  await Role.deleteOne({ name: req.params.roleName });
  res.json({ success: true });
});

// API endpoint to create a new role-group instance, requiring a role id and group id when called
app.post("/api/roles-groups", async (req, res) => {
  const { roleId, groupId } = req.body;
  await RoleGroup.create({ roleId, groupId });
  res.json({ success: true });
});

// API endpoint, that first calls the syncgroups function to ensure no concurrency errors, then returns all roles, groups and role-group 
app.get("/api/roles-groups", async (req, res) => {
  syncGroups();
  const roles = await Role.find();
  const groups = await Group.find();
  const roleGroups = await RoleGroup.find();
  res.json({ roles, groups, roleGroups });
});

// API endpoint to create a chat, requiring the name of the chat and the entra ids of all the users contained
// creates a chat, and a userchat instance for every user added. creates a notification for every user contained in the chat
app.post("/api/chat", async (req, res) => {
  try {
    const { chatName, entraIds } = req.body;
    if (!chatName || !Array.isArray(entraIds) || entraIds.length < 2) {
      return res.status(400).json({ error: "chatName and entra ids required" });
    }
    const users = await User.find(
      { entraId: { $in: entraIds } },
      { _id: 1, entraId: 1 }
    );
    if (users.length === 0) {
      return res.status(404).json({ error: "No valid users found" });
    }
    const chat = await Chat.create({ chatName });
    const userChatLinks = users.map(u => ({
      userId: u._id,
      chatId: chat._id
    }));
    await UserChat.insertMany(userChatLinks)
    await Notification.insertMany(
      users.map(u => ({
        userId: u._id,
        type: "CHAT_ADDED",
        title: "New Chat",
        body: `You were added to ${chat.chatName}`,
        relatedId: chat._id
      }))
    );

    users.forEach(u => {
      io.to(`user_${u.entraId}`).emit("chatCreated", chat);
    });

    res.status(201).json(chat);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "failed to create chat" });
  }
});

// POST API endpoint to create a new message instance, requires the id of the chat and the sender.
// Creates an instance of the message table, sends notifications to every user in teh chat 
app.post("/api/message", async (req, res) => {
  try {
    const { chatId, senderEntraId, text } = req.body;

    if (!chatId || !senderEntraId || !text) {
      return res.status(400).json({ error: "chatId, senderEntraId and text required" });
    }

    const senderObjectId = await getUserObjectIdByEntraId(senderEntraId);

    if (!senderObjectId) {
      return res.status(404).json({ error: "Sender not found" });
    }

    const message = await Message.create({
      chatId,
      senderId: senderObjectId,
      text
    });

    const populatedMessage = await Message.findById(message._id)
      .populate("senderId", "firstName surname");

    const members = await UserChat.find({
      chatId,
      userId: { $ne: senderObjectId }
    }).populate("userId", "entraId");

    await Notification.insertMany(
      members.map(m => ({
        userId: m.userId._id,
        type: "NEW_MESSAGE",
        title: "New Message",
        body: "You received a new chat message",
        relatedId: chatId
      }))
    );

    io.to(`chat_${chatId}`).emit("newMessage", populatedMessage);

    members.forEach(m => {
      io.to(`user_${m.userId.entraId}`).emit("notification", {
        type: "NEW_MESSAGE",
        relatedId: chatId
      });
    });

    res.status(201).json(populatedMessage);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "failed to send message" });
  }
});

// GET API endpoint, retrieves every chat instance the user of a provided entra id is in.
app.get("/api/chat/:entraId", async (req, res) => {
  try {
    const { entraId } = req.params;

    if (!entraId) {
      return res.json([]);
    }
    const user = await User.findOne({entraId}).select("_id");
    if (!user) {
      return res.json([{error: "User is required "}]);
    }
    const userChats = await UserChat.find({ userId: user._id }).select("chatId");
    if (!userChats.length) {
      return res.json([{error:"user is required"}]);
    }
    const chatIds = userChats.map(uc => uc.chatId);
    const chats = await Chat.find({ _id: { $in: chatIds } }).sort({ updatedAt: -1 }).lean();
    return res.json(chats);
  } catch (err) {
    console.error(err);
    return res.json([{error: "Failed to fetch chats"}]);
  }
});

// GET API endpoint that retrieves every user from the database.
// with eevery call the users are reseeded from the graph API
app.get("/api/users", async (req, res) => {
  try {
    seedUSers(); 
    const users = await User.find({}, {
      firstName: 1,
      surname: 1,
      email: 1,
      jobTitle: 1,
      department: 1,
      entraId: 1,
    }).sort({ firstName: 1 });
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({error: "Failed to fetch users"});
  }
});

// GET API endpoint that retrieves all of the messages associated with a chatid, 
// returns them in the order they were sent
app.get("/api/messages/:chatId", async (req, res) => {
  try {
    const { chatId } = req.params;
    const messages = await Message.find({ chatId }).populate("senderId", "firstName surname").sort({sentAt: 1});
  res.json(messages);
  } catch (err) {
    console.error(err);
    res.status(500).json({error: "failed to fetch messages"});
  }
});

// GET API endpoint that retrieves all of the tickets a user is a member of according to their entra id
// each ticket is returned with its corresponding data from the onboarding or support ticket table
app.get("/api/ticket/:entraId", async (req, res) => {
  try {
    const { entraId } = req.params;
    if (!entraId) return res.json([]);

    const user = await User.findOne({ entraId });
    if (!user) return res.json([]);

    const isAdmin = verifiedEmails.includes(user.email.toLowerCase());

    const tickets = isAdmin
    ? await Ticket.find().sort({ createdAt: -1 }).lean()
    : await (async () => {
        const memberships = await TicketMember.find({ memberId: user._id });
        const ticketIds = memberships.map(m => m.ticketId);
        return Ticket.find({ _id: { $in: ticketIds } }).sort({ createdAt: -1 }).lean();
      })();
    const enrichedTickets = [];

    for (const ticket of tickets) {
      let details = null;
      if (ticket.ticketType === "SUPPORT") {
        details = await SupportTicket.findOne({ ticketId: ticket._id }).lean();
      }
      if (ticket.ticketType === "ONBOARDING") {
        details = await OnboardingTicket.findOne({ ticketId: ticket._id }).lean();
      }
      enrichedTickets.push({ ...ticket, details });
    }

    res.json(enrichedTickets);
  } catch (err) {
    console.error("GET /api/ticket failed:", err);
    res.json([]);
  }
});

// POST API endpoint to create a new ticket, as well as a corresponding ticket type instance
app.post("/api/ticket", async (req, res) => {
  try {
    const { entraId, ticketType } = req.body;
    const creatorId = await getUserObjectIdByEntraId(entraId);

    if (!creatorId || !ticketType) {
      return res.status(400).json({ error: "invalid payload" });
    }

    const ticket = await Ticket.create({ ticketType, creatorId });

    await TicketMember.create({
      ticketId: ticket._id,
      memberId: creatorId
    });

    if (ticketType === "SUPPORT") {
      await SupportTicket.create({
        ticketId: ticket._id,
        ticketBody: req.body.ticketBody,
        supportType: req.body.supportType
      });
    }

    if (ticketType === "ONBOARDING") {
      await OnboardingTicket.create({
        ticketId: ticket._id,
        onboardedName: req.body.onboardedName,
        onboardedEmail: req.body.onboardedEmail,
        onboardedPhone: req.body.onboardedPhone,
        onboardedDepartment: req.body.onboardedDepartment,
        onboardedManager: req.body.onboardedManager,
        onboardedRole: req.body.onboardedRole
      });
    }
    await createNotification(
      creatorId,
      "TICKET_ADDED",
      "Ticket Created",
      `Your ${ticketType} ticket was created`,
      ticket._id
    );

    io.emit("ticketCreated", ticket);
    
    res.status(201).json(ticket);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "failed to create ticket" });
  }
});

// GET API endpoint that retrieves all of the data of the ticket, corresponding to its id
app.get("/api/tickets/:ticketId", async (req, res) => {
  try {
    const { ticketId } = req.params;
    const ticket = await Ticket.findById(ticketId).lean();
    if (!ticket) return res.status(404).json({});

    let details = null;
    if (ticket.ticketType === "SUPPORT") {
      details = await SupportTicket.findOne({ ticketId }).lean();
    }
    if (ticket.ticketType === "ONBOARDING") {
      details = await OnboardingTicket.findOne({ ticketId }).lean();
    }

    const comments = await TicketComment.find({ ticketId })
      .populate("senderId", "firstName surname")
      .sort({ sentAt: 1 })
      .lean();

    res.json({ ...ticket, details, comments });
  } catch (err) {
    console.error("GET /api/tickets/:ticketId failed:", err);
    res.status(500).json({});
  }
});

// POST API endpoint to create a new tickrt comments, requires the sender id, the content of the message, and the id of the ticket
// creates a notificiation for every user found in the ticket
app.post("/api/ticket-comment", async (req, res) => {
  try {
    const { ticketId, senderEntraId, message } = req.body;
    if (!ticketId || !senderEntraId || !message) {
      return res.status(400).json({ error: "invalid payload" });
    }
    const senderId = await getUserObjectIdByEntraId(senderEntraId);
    if (!senderId) {
      return res.status(404).json({ error: "user not found" });
    }
    const comment = await TicketComment.create({
      ticketId,
      senderId,
      message
    });

    const populatedComment = await TicketComment.findById(comment._id)
      .populate("senderId", "firstName surname");

    const members = await TicketMember.find({ ticketId }).populate("memberId", "entraId");

    await Notification.insertMany(
      members.map(m => ({
        userId: m.memberId._id,
        type: "NEW_COMMENT",
        title: "Ticket Updated",
        body: "New comment on your ticket",
        relatedId: ticketId
      }))
    );

    io.to(`ticket_${ticketId}`).emit("newTicketComment", populatedComment);

    members.forEach(m => {
      io.to(`user_${m.memberId.entraId}`).emit("notification", {
        type: "NEW_COMMENT",
        relatedId: ticketId
      });
    });

    res.status(201).json(populatedComment);
  } catch (err) {
    console.error("POST /api/ticket-comment failed:", err);
    res.status(500).json({});
  }
});

// POST API endpoint that creates a user according to the provided ticket onboarding.
// Generates a one time use password for the account. checks to see if a user already has the provided email.
// calls the create graph user function with the provided user details. creates an instance of the user table corresponding to this.
// Sends an SMS to the provided phone number containing the user's password.
app.post("/api/onboarding/:ticketId/create-entra-user", async (req, res) => {
  try {
    const { ticketId } = req.params;

    const ticket = await Ticket.findById(ticketId);
    if (!ticket || ticket.ticketType !== "ONBOARDING") {
      return res.status(400).json({ error: "Invalid onboarding ticket" });
    }

    const onboarding = await OnboardingTicket.findOne({ ticketId });
    if (!onboarding) {
      return res.status(404).json({ error: "Onboarding details not found" });
    }

    const existingUser = await User.findOne({ email: onboarding.onboardedEmail });
    if (existingUser) {
      return res.json({ userExists: true });
    }

    const password = generator.generate({
      length: 15,
      numbers: true,
      symbols: true,
      uppercase: true,
      lowercase: true,
      strict: true
    });

    const tenantDomain = "CharlieSSmithoutlook.onmicrosoft.com";

    const alias = onboarding.onboardedEmail
      .split("@")[0]
      .replace(/[^a-zA-Z0-9]/g, "");

    const userPrincipalName = `${alias}@${tenantDomain}`;

    const graphUser = await createUserGraph({
      accountEnabled: true,
      displayName: onboarding.onboardedName,
      mailNickname: alias,
      userPrincipalName,
      jobTitle: onboarding.onboardedRole || "",
      department: onboarding.onboardedDepartment || "",
      usageLocation: "GB",
      passwordProfile: {
        forceChangePasswordNextSignIn: true,
        password
      }
    });

    await User.create({
      firstName: onboarding.onboardedName.split(" ")[0],
      surname: onboarding.onboardedName.split(" ").slice(1).join(" "),
      email: onboarding.onboardedEmail,
      phoneNumber: onboarding.onboardedPhone,
      department: onboarding.onboardedDepartment,
      manager: onboarding.onboardedManager,
      jobTitle: onboarding.onboardedRole,
      entraId: graphUser.id
    });

    if (onboarding.onboardedPhone) {
      try {
        const response = await vonage.sms.send({
          to: onboarding.onboardedPhone,
          from: "ITOnboard",
          text: `Your account has been created. Login: ${userPrincipalName} Temporary password: ${password}`
        });
        console.log("SMS response:", JSON.stringify(response, null, 2));
      } catch (smsErr) {
        console.error("SMS error:", smsErr.message);
      }
    }

    res.json({
      created: true,
      login: userPrincipalName,
      password,
      entraId: graphUser.id
    });
  } catch (err) {
    console.error("Create Entra user failed:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET API endpoint that retrieves all of the users notifications
app.get("/api/notifications/:entraId", async (req, res) => {
  try {
    const userId = await getUserObjectIdByEntraId(req.params.entraId);
    if (!userId) return res.json([]);
    const notifications = await Notification.find({userId}).sort({ createdAt: -1 });
    res.json(notifications);}
  catch (err) {
    console.error(err);
    res.json([]);
  }
});

// PUT API endpoint that edits a notification and marks it as read
app.put("/api/notifications/:id/read", async (req, res) => {
  try {
    await Notification.findByIdAndUpdate(
      req.params.id,
      { isRead: true }
    );
    res.json({ success: true });}
  catch (err) {
    res.status(500).json({ success: false });
  }
});

// PUT API endpoint that marks a chat messages as read by a specific user.
app.put("/api/messages/:chatId/read/:entraId", async (req, res) => {
  try {
    const userId = await getUserObjectIdByEntraId(req.params.entraId);

    await Message.updateMany(
      {
        chatId: req.params.chatId,
        "readBy.userId": { $ne: userId }
      },
      {$push: {
          readBy: {
            userId,
            readAt: new Date()
          }
        }
      }
    );

    io.to(`chat_${req.params.chatId}`).emit("messagesRead", {
      chatId: req.params.chatId,
      entraId: req.params.entraId
    });

    res.json({ success: true });} 
    catch (err) {
    res.status(500).json({ success: false });
  }
});

// GET API endpoint that retrieves all of the calendar events, of the provided entraid
app.get("/api/calendar/:entraId", async (req, res) => {
  try {
    const { entraId } = req.params;

    const user = await User.findOne({ entraId });
    if (!user) {
      return res.status(404).json([]);
    }
    const events = await CalendarEvent.find({
      $or: [
        { userId: user._id },
        { attendees: user.email }
      ]
    }).sort({ start: 1 });

    res.json(events);
  } catch (err) {
    console.error(err);
    res.status(500).json([]);
  }
});


// GET API endpoint that updates all of the groups based off of a Graph API call, then returns the new total groups.
app.get("/api/groups/sync", async (req, res) => {
  try {
    const token = await getAccessToken();

    const response = await fetch("https://graph.microsoft.com/v1.0/groups", {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (!response.ok) {
      const err = await response.text();
      return res.status(500).json({ error: err });
    }

    const data = await response.json();
    const graphGroups = data.value || [];

    for (const g of graphGroups) {
      await Group.updateOne(
        { groupId: g.id },
        { groupId: g.id, name: g.displayName },
        { upsert: true }
      );
    } 

    const groups = await Group.find();
    res.json(groups);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to sync groups" });
  }
});

// Function to synchronise the groups stored in the database with the groups stored in the Azure tenant
async function syncGroups() {
  try {
    const token = await getAccessToken();
    // makes a call to the Graph API, retrieving all the groups from the endpoint
    const response = await fetch("https://graph.microsoft.com/v1.0/groups", {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) return;
    
    const data = await response.json();
    const graphGroups = data.value || [];
    // iterates through every group retrieved.
    // if found in the database any changes are updated.
    // if it does not exist already, the Group instance is created
    for (const g of graphGroups) {
      await Group.updateOne(
        { groupId: g.id },
        { groupId: g.id, name: g.displayName },
        { upsert: true }
      );
    }
  } catch (err) {
    console.error("syncGroups error:", err);
  }
}

// GET API endpoint to retrieve all of the groups according to assignment rules.
app.get("/api/onboarding/:ticketId/group-preview", async (req, res) => {
  try {
    const { ticketId } = req.params;
    syncGroups()
    const onboarding = await OnboardingTicket.findOne({ ticketId });
    if (!onboarding) return res.status(404).json({ error: "Not found" });

    const allGroups = await Group.find();
    const allRoles = await Role.find();
    const allRoleGroups = await RoleGroup.find();

    const fields = {
      department: onboarding.onboardedDepartment,
      jobTitle: onboarding.onboardedRole,
      manager: onboarding.onboardedManager
    };

    const autoGroupIds = new Set();

    for (const role of allRoles) {
      const [field, value] = role.name.split(":");
      if (fields[field]?.toLowerCase() === value?.toLowerCase()) {
        const links = allRoleGroups.filter(rg => String(rg.roleId) === String(role._id));
        links.forEach(l => autoGroupIds.add(String(l.groupId)));
      }
    }

    const autoGroups = allGroups.filter(g => autoGroupIds.has(String(g._id)));
    const otherGroups = allGroups.filter(g => !autoGroupIds.has(String(g._id)));

    res.json({ autoGroups, otherGroups });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to get group preview" });
  }
});

app.post("/api/groups/:groupId/add-member", async (req, res) => {
  try {
    const { entraUserId } = req.body;
    const { groupId } = req.params;

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });

    const token = await getAccessToken();

    const response = await fetch(
      `https://graph.microsoft.com/v1.0/groups/${group.groupId}/members/$ref`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          "@odata.id": `https://graph.microsoft.com/v1.0/directoryObjects/${entraUserId}`
        })
      }
    );

    if (!response.ok) {
      const err = await response.text();
      console.log("Add member error:", err);
      return res.status(500).json({ error: err });
    }

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to add member" });
  }
});

// GET API endpoint, returns the information of a user according to their entra id 
app.get("/api/admin/user/:entraId", async (req, res) => {
  try {
    const user = await User.findOne({ entraId: req.params.entraId });
    if (!user) return res.status(404).json({ error: "User not found" });

    const token = await getAccessToken();

    const [groupsRes, rolesRes] = await Promise.all([
      fetch(`https://graph.microsoft.com/v1.0/users/${req.params.entraId}/memberOf`, {
        headers: { Authorization: `Bearer ${token}` }
      }),
      fetch(`https://graph.microsoft.com/v1.0/users/${req.params.entraId}/appRoleAssignments`, {
        headers: { Authorization: `Bearer ${token}` }
      })
    ]);

    const groupsData = await groupsRes.json();
    const rolesData = await rolesRes.json();

    res.json({
      user,
      groups: groupsData.value || [],
      roles: rolesData.value || []
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch user details" });
  }
});

// PUT API endpoint to update the characteristics of a user.
app.put("/api/admin/user/:entraId", async (req, res) => {
  try {
    const { department, jobTitle, manager } = req.body;

    await User.updateOne(
      { entraId: req.params.entraId },
      { department, jobTitle, manager }
    );

    const token = await getAccessToken();
    // makes a call to the Graph API to update the user's information in that form
    await fetch(`https://graph.microsoft.com/v1.0/users/${req.params.entraId}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ department, jobTitle })
    });

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update user" });
  }
});

// DELETE API endpoint to remove a user from a group accoridng to their entra id and the groups id
app.delete("/api/admin/user/:entraId/group/:groupId", async (req, res) => {
  try {
    const token = await getAccessToken();
    // makes a DELETE call to the graph API to remove the specified user from the group 
    const response = await fetch(
      `https://graph.microsoft.com/v1.0/groups/${req.params.groupId}/members/${req.params.entraId}/$ref`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      }
    );

    if (!response.ok) {
      const err = await response.text();
      return res.status(500).json({ error: err });
    }

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to remove from group" });
  }
});

// PUT API endpoint to update a ticket if it has been closed / opened or marked as priority 
app.put("/api/tickets/:ticketId/update", async (req, res) => {
  try {
    const { status, priority } = req.body;
    await Ticket.findByIdAndUpdate(req.params.ticketId, { status, priority });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update ticket" });
  }
});

// GET API endpoint to check if a user is an admin, by comparin their email against the verified emails array
app.get("/api/admin/check/:entraId", async (req, res) => {
  try {
    const user = await User.findOne({ entraId: req.params.entraId });
    if (!user) return res.json({ isAdmin: false });
    res.json({ isAdmin: verifiedEmails.includes(user.email.toLowerCase()) });
  } catch (err) {
    res.json({ isAdmin: false });
  }
});

// DELETE API endpoint that deletes a message, according to its message id
app.delete("/api/message/:messageId", async (req, res) => {
  try {
    const { entraId } = req.body;
    const userId = await getUserObjectIdByEntraId(entraId);
    if (!userId) return res.status(403).json({ error: "Unauthorised" });

    const message = await Message.findById(req.params.messageId);
    
    if (!message) return res.status(404).json({ error: "Message not found" });
    if (String(message.senderId) !== String(userId)) {
      return res.status(403).json({ error: "You can only delete your own messages" });
    }
    await Message.findByIdAndDelete(req.params.messageId);
    io.to(`chat_${message.chatId}`).emit("messageDeleted", { messageId: req.params.messageId });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete message" });
  }
});

// POST API endpoint to create a calendar event
app.post("/api/calendar/event", async (req, res) => {
  try {
    const {
      creatorEntraId,
      subject,
      start,
      end,
      attendees
    } = req.body;

    const creator = await User.findOne({
      entraId: creatorEntraId
    });
    if (!creator) {
      return res.status(404).json({
        error: "User not found"
      });
    }

    const event = await CalendarEvent.create({
      userId: creator._id,
      subject,
      start: new Date(start),
      end: new Date(end),
      attendees
    });
    
    const attendeeUsers = await User.find({ email: { $in: attendees } });
    
    await Promise.all(
      attendeeUsers.map(u =>
        createNotification(
          u._id,
          "EVENT_ADDED",
          "New Calendar Event",
          `You have been invited to ${subject}`,
          event._id
        )
      )
    );
    
    res.status(201).json(event);

    res.status(201).json(event);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: "Failed to create event"
    });
  }
});

// Initiates all the socket.io connections to enable real-time updates
io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);
  socket.on("joinUserRoom", (entraId) => {
    socket.join(`user_${entraId}`);
  });
  socket.on("joinChatRoom", (chatId) => {
    socket.join(`chat_${chatId}`);
  });
  socket.on("joinTicketRoom", (ticketId) => {
    socket.join(`ticket_${ticketId}`);
  });
  socket.on("disconnect", () => {
    console.log("Socket disconnected");
  });
});

const PORT = 5001;
server.listen(PORT, () => {
  console.log(`Server running on ${PORT}`);
});