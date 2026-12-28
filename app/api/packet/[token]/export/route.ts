import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { findToken } from "@/lib/tokens";
import { parseAnswers } from "@/lib/packet-detail";
import { canEmployerReadResponse } from "@/lib/privacy";
import { privateFeedbackVisible } from "@/lib/domain";
import { csvCell, verificationLevel } from "@/lib/identity";
export const dynamic = "force-dynamic";
// ATS-friendly export for the employer holding the share link.
// Same consent gates as the packet page; private feedback only if opted in.
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const format = new URL(req.url).searchParams.get("format") ?? "json";
  const t = await findToken(token, "packet_share");
  if (!t?.shareLinkId || t.expired) return NextResponse.json({ error: "invalid" }, { status: 404 });
  const share = await db.shareLink.findUnique({ where: { id: t.shareLinkId },
    include: { packet: { include: { owner: true, referees: { include: { response: true, consents: true } } } } } });
  if (!share || share.revokedAt || share.expiresAt < new Date())
    return NextResponse.json({ error: "expired" }, { status: 410 });
  const packet = share.packet;
  const references = packet.referees
    .filter((r) => r.slot === "primary" || (share.showBackup && r.slot === "backup"))
    .map((r) => {
      const resp = r.response;
      const full = resp && canEmployerReadResponse(r.consents);
      return {
        name: resp?.confirmedName ?? r.name, title: resp?.confirmedTitle ?? r.title,
        company: resp?.confirmedCompany ?? r.company, relationship: r.relationship,
        email: resp?.confirmedEmail ?? r.email, phone: resp?.confirmedPhone ?? r.phone,
        preferredContact: resp?.preferredContact, availability: resp?.availability,
        timezone: resp?.timezone, status: r.status,
        verification: verificationLevel(resp?.confirmedEmail ?? r.email, resp?.confirmedCompany ?? r.company),
        submittedAt: resp?.submittedAt, updatedAt: resp?.updatedAt,
        wouldWorkAgain: full ? resp.wouldWorkAgain : null,
        statement: resp?.shareStatement ? resp.writtenStatement : null,
        privateFeedback: resp && privateFeedbackVisible(resp) ? resp.privateFeedback : null,
        answers: full ? parseAnswers(resp.style, resp.answers) : [],
        signature: full ? resp.signatureName : null,
      };
    });
  const payload = { candidate: packet.owner.name ?? packet.owner.email,
    employer: packet.employerName, role: packet.roleTitle,
    exportedAt: new Date().toISOString(), references };
  if (format === "csv") {
    const rows = [["candidate", "employer", "role", "reference", "title", "company", "email", "phone",
      "status", "verification", "submittedAt", "wouldWorkAgain", "answers"].join(",")];
    for (const r of references) rows.push([payload.candidate, payload.employer, payload.role,
      r.name, r.title, r.company, r.email, r.phone, r.status, r.verification,
      r.submittedAt?.toISOString(), r.wouldWorkAgain,
      r.answers.map((a) => `${a.question}: ${a.answer}`).join(" | ")].map(csvCell).join(","));
    return new NextResponse(rows.join("\n"), { headers: {
      "content-type": "text/csv", "content-disposition": "attachment; filename=refready-packet.csv" } });
  }
  return NextResponse.json(payload, { headers: {
    "content-disposition": "attachment; filename=refready-packet.json" } });
}
