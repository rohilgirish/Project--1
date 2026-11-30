# Model refresh and runtime verification

The supported cloud Flash default is now `gemini-3.8-flash`. The previous 2.5 Flash endpoint returned HTTP 404 for new users. This change preserves the Firebase AI Logic SDK, App Check and exact consent gate. Existing local environment overrides must be updated separately; rebuild and redeploy after changing them. Test the actual hosted response before marking cloud inference verified.

For Gemini Nano use current Chrome Desktop, not automation or mobile. Enable the documented multimodal Prompt API flag if available, restart Chrome, and inspect `chrome://on-device-internals`. Check `LanguageModel.availability({expectedInputs:[{type:'text',languages:['en']}]})` and separately with `{type:'image'}` appended. If downloadable, use the application's explicit initialization button. A real on-device SDK response, valid output and actual inference-source metadata are required; unavailable remains blocked. Use a compatible second device if necessary. Never route raw private data to cloud as a workaround.

References: https://firebase.google.com/docs/ai-logic/models ; https://firebase.google.com/docs/ai-logic/hybrid/web/get-started ; https://developer.chrome.com/docs/ai/prompt-api .
