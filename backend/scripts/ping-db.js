import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config({ quiet: true });

const dbUrl = process.env.DB_URL;

if (!dbUrl) {
  console.error("❌ DB_URL is not set. Add DB_URL to GitHub Actions secrets or backend/.env.");
  process.exit(1);
}

async function pingDatabase() {
  try {
    await mongoose.connect(dbUrl, { serverSelectionTimeoutMS: 10000 });

    const pingResult = await mongoose.connection.db.admin().ping();
    await mongoose.connection.db.collection("users").findOne({}, { projection: { _id: 1 } });

    console.log("✅ MongoDB Atlas keep-alive ping succeeded:", pingResult);
  } catch (error) {
    console.error("❌ MongoDB Atlas keep-alive ping failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

pingDatabase();
