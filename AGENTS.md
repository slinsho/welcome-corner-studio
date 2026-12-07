# Project architecture rules

- Event emails are initiated only after a successful app action, and the Edge Function rechecks the signed-in actor and persisted event before sending; this prevents trusting client-supplied event claims.
- Email delivery uses a private, service-role-only event-key table to prevent a repeated request from resending the same action notice; this limits accidental or abusive duplicate mail.
- Reel limits share one client validator and are independently enforced by Storage and the database; this keeps upload feedback consistent without relying on browser checks alone.
- Battle side-to-song selection stays in a pure `src/lib` helper, making each vote target explicit and testable.