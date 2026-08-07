import "dotenv/config";
import { auth } from "../src/lib/auth";

const email = process.env.OWNER_EMAIL;
const password = process.env.OWNER_PASSWORD;
const name = process.env.OWNER_NAME || "徐";
if (!email || !password || password.length < 12) throw new Error("Set OWNER_EMAIL and a 12+ character OWNER_PASSWORD first.");
const ownerEmail = email;
const ownerPassword = password;

async function main() {
  try {
    const result = await auth.api.signUpEmail({ body: { email: ownerEmail, password: ownerPassword, name } });
    console.log(`Owner created: ${result.user.email}`);
  } catch (error) {
    throw new Error(`Owner creation failed: ${error instanceof Error ? error.message : "unknown error"}`);
  }
}

void main();
