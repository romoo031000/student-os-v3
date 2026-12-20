# Student OS Multi-AI — Auto + Reasoning

## Files
- `app/api/ai/route.ts`: server-side provider router, reasoning mode, provider fallback.
- `app/page.tsx`: AI Assistant sends `provider: "auto"` and `mode: "reasoning"` and shows the provider/model used.

## Netlify environment variables
Add only the provider keys you actually have. At least one is required.

- `OPENAI_API_KEY`
- `ANTHROPIC_API_KEY` (Claude)
- `GEMINI_API_KEY`
- `GROQ_API_KEY`
- `OPENROUTER_API_KEY`

Optional model overrides:
- `OPENAI_MODEL` (default `gpt-5-mini`)
- `CLAUDE_MODEL` (default `claude-sonnet-4-5`)
- `GEMINI_MODEL` (default `gemini-2.5-pro`)
- `GROQ_MODEL` (default `openai/gpt-oss-120b`)
- `OPENROUTER_MODEL` (default `openai/gpt-oss-120b`)
- `AI_PROVIDER_ORDER` (default `openai,claude,gemini,groq,openrouter`)
- `APP_URL` (OpenRouter attribution header; default Student OS URL)
- `APP_PASSCODE` (existing optional app passcode; keep current value if already used)

Set variables in Netlify: Site configuration → Environment variables. After adding/changing keys, trigger a new deploy. Never put provider API keys in `NEXT_PUBLIC_*`, browser code, GitHub, or this ZIP.

## Behavior
- `provider: "auto"` tries configured providers in `AI_PROVIDER_ORDER`.
- It falls back on authentication, model-not-found, timeout, rate-limit, and server errors (401/403/404/408/429/5xx).
- Mode is fixed to reasoning. OpenAI uses Responses API reasoning effort `high`; Claude uses extended thinking; Gemini uses thinking budget; Groq/OpenRouter send `reasoning_effort: high` (actual support depends on selected model).
- Assistant messages display the provider and model that returned the answer.
- Text, DOCX, image, and PDF attachments are normalized. Groq/OpenRouter adapter sends a note instead of PDF bytes because PDF document input is not implemented there; OpenAI, Claude, and Gemini adapters pass PDF data.
- Existing AI chat history stays in the current page state as before; this patch does not add persistent chat history.

## Antigravity
Google Antigravity is an agentic coding environment, not a general-purpose public chat-completions API provider. It is not included in automatic chat fallback. It can be integrated separately as a development workflow/agent if a supported official API or MCP endpoint is provided.

## Important
- API usage is billed separately by each provider. A ChatGPT/Claude consumer subscription does not automatically fund API usage.
- Auto fallback is not a guarantee of free service. It only tries other configured keys/models.
- This source archive does not include the root `package.json` or full project configuration. A full Netlify build must be run in the complete repository after replacing the files.
