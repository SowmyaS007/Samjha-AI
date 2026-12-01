# Roadmap

- [ ] Check all six screens in the running app (sample notice, upload, explanation, chat, checklist download)
- [ ] Ask Samjha stays stuck after a reply: find the cause, reset loading/mic state, error handling
- [ ] Local-language voice sounds robotic: pick the best native voice per language, conversational spoken explanation, graceful fallback when no native voice
- [ ] Docker: document upload fails with `configuration_error` — trace the AI key handling, show a clear "AI not set up" message, keep the app starting without a key, document local setup
- [ ] Replace the AI time limits with streamed AI calls (a cancelled AI call still bills; streaming avoids the platform's request cut-off)
