import fs from "fs";
import path from "path";
import type { Prisma } from "@/generated/prisma/client";

describe("User Model & Auth.js OAuth Compatibility (F6)", () => {
  const schemaPath = path.resolve(process.cwd(), "prisma/schema.prisma");
  const schemaContent = fs.readFileSync(schemaPath, "utf-8");

  // Extract User model definition from schema.prisma
  const userModelMatch = schemaContent.match(/model\s+User\s+{([^}]+)}/s);
  const userModelContent = userModelMatch ? userModelMatch[1] : "";

  it("should have image String? field on User model for OAuth profile picture", () => {
    // Auth.js passes `image` from Google OAuth profile.
    // If missing from schema, user creation fails.
    expect(userModelContent).toMatch(/^\s*image\s+String\?/m);
  });

  it("should have default 20,000 cents ($200.00) buffer on User model", () => {
    // Auth.js does not provide `buffer` on OAuth sign-in.
    // Spec §D2 and Repo Map §4.2 require buffer Int @default(20000).
    expect(userModelContent).toMatch(/^\s*buffer\s+Int\s+@default\(20000\)/m);
  });

  it("verifies OAuth registration payload fields are satisfied by User model schema", () => {
    // Google OAuth adapter creates users with these fields:
    const oauthFields = ["name", "email", "image", "emailVerified"];
    for (const field of oauthFields) {
      const fieldRegex = new RegExp(`^\\s*${field}\\s+`, "m");
      expect(userModelContent).toMatch(fieldRegex);
    }
  });

  it("allows creating a User without buffer and with image via Prisma input type", () => {
    const input: Prisma.UserCreateInput = {
      name: "Google User",
      email: "user@example.com",
      image: "https://lh3.googleusercontent.com/avatar.jpg",
    };
    expect(input.name).toBe("Google User");
    expect(input.image).toBe("https://lh3.googleusercontent.com/avatar.jpg");
    expect(input.buffer).toBeUndefined();
  });
});
