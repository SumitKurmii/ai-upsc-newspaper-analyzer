require("dotenv").config();

const express = require("express");
const path = require("node:path");
const { createHash, timingSafeEqual } = require("node:crypto");
const cors = require("cors");

const analyzeRoute = require("./routes/analyze");
const { createPublicQuota } = require("./middleware/publicQuota");

const app = express();
const servingClient = process.env.SERVE_CLIENT === "true";
const demoPassword = process.env.DEMO_PASSWORD;
const publicAccess = servingClient && process.env.PUBLIC_ACCESS === "true";

if (servingClient && !process.env.GEMINI_API_KEY) {
    throw new Error("Hosted Analyzer requires GEMINI_API_KEY.");
}
if (servingClient && !publicAccess && !demoPassword) {
    throw new Error("Private Analyzer requires DEMO_PASSWORD.");
}

const digest = (value) => createHash("sha256").update(value).digest();

// Allow requests only from the deployed frontend (or localhost in dev)
const allowedOrigins = [
    process.env.CLIENT_URL || "http://localhost:5173",
    process.env.RENDER_EXTERNAL_URL,
    "http://localhost:5173", // always allow local dev
];

app.use(cors({
    origin: (origin, callback) => {
        // Allow requests with no origin (e.g. mobile apps, curl, Render health checks)
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error(`CORS: origin ${origin} not allowed`));
        }
    },
    credentials: true,
}));

app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
});

if (servingClient && !publicAccess) {
    const expected = digest("Basic " + Buffer.from("demo:" + demoPassword).toString("base64"));
    app.use((req, res, next) => {
        res.set("Cache-Control", "no-store");
        const supplied = digest(req.get("authorization") || "");
        if (!timingSafeEqual(supplied, expected)) {
            res.set("WWW-Authenticate", 'Basic realm="UPSC Analyzer demo"');
            return res.status(401).json({ success: false, message: "Demo sign-in required." });
        }
        next();
    });
}

if (publicAccess) {
    const dailyLimit = Number(process.env.PUBLIC_ANALYSES_PER_DAY ?? "25");
    app.use("/api/analyze", createPublicQuota({ dailyLimit }));
}
app.use(express.json({ limit: "2mb" }));
app.use("/api/analyze", analyzeRoute);
app.use("/api", (_req, res) => res.status(404).json({ success: false, message: "API route not found." }));

if (servingClient) {
    const clientDir = path.join(__dirname, "../client/dist");
    app.use(express.static(clientDir));
    app.get(["/", "/about", "/contact", "/daily-papers", "/my-uploads"], (_req, res) => res.sendFile(path.join(clientDir, "index.html")));
}

app.use((error, _req, res, _next) => {
    if (error.code === "LIMIT_FILE_SIZE" || error.type === "entity.too.large") {
        return res.status(413).json({ success: false, message: "Upload too large. Maximum PDF size is 10 MB." });
    }
    if (error.code === "LIMIT_UNEXPECTED_FILE") {
        return res.status(400).json({ success: false, message: "Send one PDF in the newspaper field." });
    }
    if (error.status === 400) {
        return res.status(400).json({ success: false, message: "Invalid request." });
    }
    console.error("Request failed:", error.code || error.name);
    res.status(500).json({ success: false, message: "Request failed." });
});

const PORT = process.env.PORT || 7001;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});