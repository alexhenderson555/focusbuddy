import { randomUUID } from "node:crypto";

export function createJitsiRoomSlug(): string {
  return `focusbuddy-${randomUUID()}`;
}

export function jitsiRoomUrl(slug: string): string {
  return `https://meet.jit.si/${slug}`;
}
