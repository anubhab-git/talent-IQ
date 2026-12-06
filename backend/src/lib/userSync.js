import User from "../models/User.js";
import { upsertStreamUser } from "./stream.js";

/**
 * Upserts a user in MongoDB by clerkId or email and syncs them to Stream Chat.
 * Matching by email as well as clerkId avoids E11000 duplicate-key errors when
 * a user re-registers or switches Clerk instances with an existing email.
 */
export async function upsertAppUser({ clerkId, email, name, profileImage = "" }) {
  let user;

  try {
    user = await User.findOneAndUpdate(
      { $or: [{ clerkId }, { email }] },
      { $set: { clerkId, email, name, profileImage } },
      { upsert: true, new: true }
    );
  } catch (error) {
    if (error?.code !== 11000) throw error;

    // Retry without upsert if a concurrent request inserted the same user first
    user = await User.findOneAndUpdate(
      { $or: [{ clerkId }, { email }] },
      { $set: { clerkId, email, name, profileImage } },
      { new: true }
    );
  }

  await upsertStreamUser({
    id: clerkId.toString(),
    name: user.name,
    image: user.profileImage,
  });

  return user;
}
