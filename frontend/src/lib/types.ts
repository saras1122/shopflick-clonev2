/** Shared DTOs, mirroring API_SPEC §1.3. */
export type Role = "GENERAL" | "ADMIN";

export type UserDto = { id: number; name: string; email: string; role: Role; createdAt: string };
