import bcrypt from "bcryptjs";
import type { SeedUser } from "@/features/auth/types";

/**
 * In-memory user store. Step 8 swaps this for a Prisma-backed Postgres adapter
 * by replacing the import and matching the same interface. No call sites change.
 *
 * Demo passwords (visible only because this is mock):
 * - admin@tetraguard.com / admin123
 * - mlro@tetraguard.com / mlro1234
 * - investigator@tetraguard.com / invest123
 * - analyst@tetraguard.com / analyst1
 */
const HASH_ROUNDS = 10;

const seedUsers: SeedUser[] = [
  {
    id: "u_admin",
    email: "admin@tetraguard.com",
    fullName: "Atharva Patel",
    passwordHash: bcrypt.hashSync("admin123", HASH_ROUNDS),
    roles: ["admin"],
    organization: "Tetraguard Demo",
  },
  {
    id: "u_mlro",
    email: "mlro@tetraguard.com",
    fullName: "Sarah Chen",
    passwordHash: bcrypt.hashSync("mlro1234", HASH_ROUNDS),
    roles: ["mlro"],
    organization: "Tetraguard Demo",
  },
  {
    id: "u_investigator",
    email: "investigator@tetraguard.com",
    fullName: "Priya Sharma",
    passwordHash: bcrypt.hashSync("invest123", HASH_ROUNDS),
    roles: ["investigator"],
    organization: "Tetraguard Demo",
  },
  {
    id: "u_analyst",
    email: "analyst@tetraguard.com",
    fullName: "James Okafor",
    passwordHash: bcrypt.hashSync("analyst1", HASH_ROUNDS),
    roles: ["analyst"],
    organization: "Tetraguard Demo",
  },
];

export const usersStore = {
  async findByEmail(email: string): Promise<SeedUser | null> {
    return seedUsers.find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? null;
  },
  async findById(id: string): Promise<SeedUser | null> {
    return seedUsers.find((u) => u.id === id) ?? null;
  },
  async verifyPassword(user: SeedUser, password: string): Promise<boolean> {
    return bcrypt.compare(password, user.passwordHash);
  },
};
