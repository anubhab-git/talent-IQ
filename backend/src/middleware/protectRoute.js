import { clerkClient } from "@clerk/express";
import User from "../models/User.js";
import { upsertStreamUser } from "../lib/stream.js";

export const protectRoute = async (req, res, next) => {
  try {
    const auth = typeof req.auth === "function" ? req.auth() : req.auth;
    const clerkId = auth?.userId;

    if (!clerkId) return res.status(401).json({ message: "Unauthorized - invalid token" });

    // find user in db by clerkId, or sync from Clerk on first request (e.g. local dev without webhooks)
    let user = await User.findOne({ clerkId });

    if (!user) {
      const clerkUser = await clerkClient.users.getUser(clerkId);
      const email =
        clerkUser.emailAddresses?.find((e) => e.id === clerkUser.primaryEmailAddressId)?.emailAddress ||
        clerkUser.emailAddresses?.[0]?.emailAddress ||
        `${clerkId}@clerk.local`;
      const name =
        `${clerkUser.firstName || ""} ${clerkUser.lastName || ""}`.trim() ||
        clerkUser.username ||
        email.split("@")[0] ||
        "User";
      const profileImage = clerkUser.imageUrl || "";

      user = await User.findOneAndUpdate(
        { clerkId },
        { $setOnInsert: { clerkId, email, name, profileImage } },
        { upsert: true, new: true }
      );

      await upsertStreamUser({
        id: clerkId.toString(),
        name: user.name,
        image: user.profileImage,
      });
    }

    // attach user to req
    req.user = user;

    next();
  } catch (error) {
    console.error("Error in protectRoute middleware", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};
