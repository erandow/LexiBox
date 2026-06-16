import type { User } from "@prisma/client";
import type { User as UserDto } from "@lexibox/shared";

/** Map a persisted User to the public DTO — never exposes `passwordHash`. */
export function toUserDto(user: User): UserDto {
  return {
    id: user.id,
    email: user.email,
    createdAt: user.createdAt.toISOString(),
  };
}
