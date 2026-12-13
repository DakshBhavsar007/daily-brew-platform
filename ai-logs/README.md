# AI Session Logs (`ai-logs/`)

This directory holds genuine session transcripts exported directly from the Antigravity conversation log (`transcript_full.jsonl`) without reconstruction or fabricated timestamps.

## Exported Files

- `session-messages.jsonl` — Verbatim `USER_INPUT` and `PLANNER_RESPONSE` records with exact `step_index` and UTC `created_at` timestamps extracted from Antigravity's `.system_generated/logs/transcript_full.jsonl`.
- `session-transcript.md` — Human-readable Markdown view of the same exported `USER_INPUT` and `PLANNER_RESPONSE` entries.

*(Internal raw `GENERIC` tool buffers and `SYSTEM_MESSAGE` runtime wrappers were omitted so personal desktop paths or tool dumps outside the project are excluded.)*

## How to Refresh Logs After the Final Turn

If you want to include the final assistant reply or any follow-up turns after this export, run from `backend/` (adjusting `<appDataDir>` and `<conversation-id>` if needed):

```powershell
$src = "$env:USERPROFILE\.gemini\antigravity\brain\fe8ecca8-77ad-418e-ac07-6b517a48db8d\.system_generated\logs\transcript_full.jsonl"
# Re-export USER_INPUT and PLANNER_RESPONSE records into ..\ai-logs\
```

Alternatively, export/copy the final conversation directly from the Antigravity UI after closing out your review.
