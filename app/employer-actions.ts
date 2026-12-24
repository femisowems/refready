"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { findToken } from "@/lib/tokens";
import { createSession } from "@/lib/auth";
import { inviteReferee } from "./actions";

// Candidate opens employer/People-Ops link: consent first, then a packet is
// created under their account and they land in it signed in (the emailed
// link proves inbox ownership, like a magic link).
export async function acceptEmployerRequest(fd: FormData) {
  const raw = String(fd.get("token") ?? "");
  const mode = String(fd.get("mode") ?? "add");
  const t = await findToken(raw);
  if (!t || t.expired || !t.employerRequestId || !["employer_candidate", "people_ops_consent"].includes(t.purpose)) {
    redirect("/login?error=expired");
  }
  const reqRow = await db.employerRequest.findUnique({ where: { id: t.employerRequestId } });
  if (!reqRow) redirect("/login");
  const user = await db.user.upsert({ where: { email: reqRow.candidateEmail },
    update: { name: reqRow.candidateName }, create: { email: reqRow.candidateEmail, name: reqRow.candidateName } });
  let packetId = reqRow.packetId;
  if (!packetId) {
    const packet = await db.packet.create({ data: { ownerId: user.id,
      kind: reqRow.kind === "people_ops" ? "people_ops" : "employer_request",
      employerName: reqRow.employerName, roleTitle: reqRow.roleTitle,
      requiredCount: reqRow.requiredCount, deadline: reqRow.deadline, note: reqRow.note } });
    packetId = packet.id;
    await db.employerRequest.update({ where: { id: reqRow.id },
      data: { packetId, status: "collecting", candidateConsentedAt: new Date() } });
    await db.activity.create({ data: { packetId, message: `Candidate consented to ${reqRow.employerName} reference request` } });
    if (mode === "bench") {
      // Share existing bench: copy referees and re-confirm consent per
      // employer via a fresh invite. Never silently re-share.
      const bench = await db.packet.findFirst({ where: { ownerId: user.id, id: { not: packetId } },
        orderBy: { updatedAt: "desc" }, include: { referees: { where: { slot: { in: ["primary", "backup"] } } } } });
      for (const r of bench?.referees ?? []) {
        const copy = await db.referee.create({ data: { packetId, name: r.name, email: r.email, phone: r.phone,
          title: r.title, company: r.company, relationship: r.relationship, slot: r.slot,
          personalNote: `Re-confirming your consent to be a reference for ${reqRow.employerName}.` } });
        await inviteReferee(packetId, copy.id);
      }
    }
  }
  await createSession(user.id);
  redirect(`/packets/${packetId}`);
}
