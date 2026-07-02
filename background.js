// Create context menu item on installation
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "factCheckSelection",
    title: "Fact Check with Gemini",
    contexts: ["selection"]
  });
});

// Listen for clicks on the context menu item
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "factCheckSelection") {
    // Inject a loading UI immediately to give feedback
    chrome.tabs.sendMessage(tab.id, { action: "showLoading" });

    // Retrieve API key
    chrome.storage.local.get(['geminiApiKey'], async (result) => {
      const apiKey = result.geminiApiKey;
      if (!apiKey) {
        chrome.tabs.sendMessage(tab.id, { 
          action: "showError", 
          message: "Please set your Gemini API key in the extension popup." 
        });
        return;
      }

      try {
        const textToFactCheck = info.selectionText;
        
        // Instruct Gemini to return clean, standardized JSON format
        const prompt = `You are a professional fact-checker. Fact-check the following text. 
        Respond ONLY with a valid JSON object matching this exact schema:
        {
          "verdict": "True" | "False" | "Misleading" | "Uncertain",
          "explanation": "A concise breakdown of why this statement is true, false, or misleading.",
          "confidence": "0-100%",
          "sources": ["Source name/URL 1", "Source name/URL 2"]
        }
        
        Text to fact-check: "${textToFactCheck}"`;

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json"
            }
          })
        });

        if (!response.ok) {
          throw new Error(`API returned status ${response.status}`);
        }

        const data = await response.json();
        const rawJsonText = data.candidates[0].content.parts[0].text;
        const resultJson = JSON.parse(rawJsonText);

        // Send payload back to the active tab's content script
        chrome.tabs.sendMessage(tab.id, { 
          action: "showResult", 
          data: resultJson 
        });

      } catch (error) {
        console.error(error);
        chrome.tabs.sendMessage(tab.id, { 
          action: "showError", 
          message: "Failed to process fact check. Verify your API key or network connection." 
        });
      }
    });
  }
});