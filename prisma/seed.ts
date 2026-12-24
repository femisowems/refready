// Fictional demo data. Run: npm run db:seed
// Demo candidate: jordan.ellis@example.com (sign in via magic link; in dev
// with no Postmark token the login page shows the link).
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function main() {
  const user = await db.user.upsert({ where: { email: "jordan.ellis@example.com" },
    update: { name: "Jordan Ellis" }, create: { email: "jordan.ellis@example.com", name: "Jordan Ellis", headline: "Frontend Developer, Toronto" } });
  const existing = await db.packet.findFirst({ where: { ownerId: user.id, employerName: "Northwind Health" } });
  if (existing) { console.log("Seed already present:", existing.id); return; }
  const packet = await db.packet.create({ data: { ownerId: user.id, employerName: "Northwind Health",
    roleTitle: "Senior Frontend Developer", requiredCount: 2, deadline: new Date(Date.now() + 5 * 86400000) } });
  const priya = await db.referee.create({ data: { packetId: packet.id, name: "Priya Nair", email: "priya.nair@brightcart.example",
    phone: "+1 416 555 0101", title: "Engineering Manager", company: "BrightCart", relationship: "Direct manager, 2022–2024",
    slot: "primary", status: "completed", inviteSentAt: new Date(Date.now() - 4 * 86400000) } });
  await db.response.create({ data: { refereeId: priya.id, style: "quick",
    answers: JSON.stringify({ reliable: "Yes", delivery: "Yes", strengths: ["Delivery", "Collaboration", "Problem-solving"], wouldWorkAgain: "Yes" }),
    confirmedName: "Priya Nair", confirmedTitle: "Engineering Manager", confirmedCompany: "BrightCart",
    confirmedEmail: "priya.nair@brightcart.example", confirmedPhone: "+1 416 555 0101", preferredContact: "phone",
    timezone: "America/Toronto", availability: "Tue–Thu 10am–2pm", wouldWorkAgain: "Yes",
    writtenStatement: "Jordan was one of the most reliable engineers on my team.", shareStatement: true,
    signatureName: "Priya Nair", submittedAt: new Date() } });
  for (const scope of ["be_reference", "share_contact", "employer_contact", "keep_on_bench"]) {
    await db.consent.create({ data: { refereeId: priya.id, scope, granted: true, employerName: "Northwind Health", roleTitle: "Senior Frontend Developer" } });
  }
  await db.referee.create({ data: { packetId: packet.id, name: "Daniel Okafor", email: "daniel.okafor@gmail.example",
    title: "Product Lead", company: "BrightCart", relationship: "Cross-functional partner, 2023–2024",
    slot: "primary", status: "quiet", inviteSentAt: new Date(Date.now() - 5 * 86400000), openedAt: new Date(Date.now() - 4 * 86400000) } });
  await db.referee.create({ data: { packetId: packet.id, name: "Sofia Ramirez", email: "sofia@studionorte.example",
    title: "Founder", company: "Studio Norte", relationship: "Client, 2024–2025",
    slot: "backup", status: "consented", inviteSentAt: new Date(Date.now() - 3 * 86400000) } });
  await db.activity.create({ data: { packetId: packet.id, message: "Seed packet created (1 of 2 ready)" } });
  console.log(`Seeded demo packet ${packet.id} for jordan.ellis@example.com`);
}
main().finally(() => db.$disconnect());
