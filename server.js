import express from "express";
import dotenv from "dotenv";
import cors from "cors";                     // ✅ use import instead of require
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import itrRoutes from "./routes/itrRoutes.js";
import chatbotRouter from "./routes/chatbotRouter.js";


dotenv.config({ path: "./config/.env" });

const app = express();

// Middlewares
app.use(cors());                             // ✅ allow cross-origin requests (for dev)
app.use(express.json());                     // ✅ parse JSON bodies

// Connect DB
connectDB(process.env.MONGO_URI);

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/itr", itrRoutes);
app.use("/api", chatbotRouter);



app.get("/", (req, res) => res.send("API running"));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));




