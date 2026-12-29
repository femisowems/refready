import { createEmployerRequest } from "@/app/actions";
export default function EmployerRequestForm({ kind, sent, candidate, progress }: {
  kind: "employer_asks" | "people_ops"; sent?: string; candidate?: string; progress?: string }) {
  return (<div>
    {sent && <div className="card mt-6 break-all" role="status"><strong>Request sent.</strong>
      <p className="mt-2 text-sm">Candidate link (also emailed; in dev it is logged to the server console):<br />
      <a className="break-all text-teal underline" href={candidate}>{candidate}</a></p>
      <p className="mt-2 text-sm">Your live progress link:<br /><a className="break-all text-teal underline" href={progress}>{progress}</a></p></div>}
    <form action={createEmployerRequest} className="card mt-6 space-y-4">
      <input type="hidden" name="kind" value={kind} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="employerName">Employer</label><input id="employerName" name="employerName" required className="input" placeholder="e.g. Northwind Health" autoComplete="organization" /></div>
        <div><label className="label" htmlFor="employerEmail">Your work email</label><input id="employerEmail" name="employerEmail" type="email" required className="input" placeholder="you@company.com" autoComplete="email" inputMode="email" /></div>
        <div><label className="label" htmlFor="candidateName">Candidate name</label><input id="candidateName" name="candidateName" required className="input" placeholder="e.g. Jordan Ellis" autoComplete="name" /></div>
        <div><label className="label" htmlFor="candidateEmail">Candidate email</label><input id="candidateEmail" name="candidateEmail" type="email" required className="input" placeholder="candidate@example.com" autoComplete="email" inputMode="email" /></div>
        <div><label className="label" htmlFor="roleTitle">Role</label><input id="roleTitle" name="roleTitle" required className="input" placeholder="e.g. Senior Frontend Developer" /></div>
        <div><label className="label" htmlFor="requiredCount">References needed</label>
        <select id="requiredCount" name="requiredCount" className="input" defaultValue="2"><option>1</option><option>2</option><option>3</option></select></div>
        <div><label className="label" htmlFor="deadline">Deadline (optional)</label><input id="deadline" name="deadline" type="date" className="input" /></div>
      </div>
      <div><label className="label" htmlFor="note">Note to candidate (optional)</label><textarea id="note" name="note" rows={3} className="input" placeholder="e.g. We're at final stage and hoping to wrap up references this week — thank you!" /></div>
      <fieldset className="space-y-2"><legend className="label">Custom questions for references (up to 3, optional)</legend>
      {[1,2,3].map((n) => <input key={n} name={`customQ${n}`} className="input" placeholder={`e.g. Question ${n}: How did they handle a tight deadline? (job-related only)`} aria-label={`Custom question ${n} (optional)`} maxLength={200} />)}
      </fieldset>
      <button className="btn w-full" type="submit">Send reference request</button>
      <p className="text-sm text-muted">The candidate consents first and sees the same live status you do. Nothing is shared without each reference&apos;s consent.</p>
    </form></div>);
}
