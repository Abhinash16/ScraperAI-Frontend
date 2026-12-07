// The website widget's embed snippet: socket.io first, then the widget
// (backend public/chat.js), which reads the key from the `apiKey` attribute.
// Both are served by the API server, so the origin comes from the API URL.
const DEFAULT_ORIGIN = "https://ai-api.on-track.in";

export const WIDGET_ORIGIN = (process.env.VUE_APP_API_BASE_URL || DEFAULT_ORIGIN)
  .replace(/\/api\/?$/, "")
  .replace(/\/$/, "");

export function embedSnippet(apiKey) {
  const close = "</" + "script>";
  const open = "<" + "script";
  // chat.js talks to ai-api.on-track.in unless told otherwise
  const server = WIDGET_ORIGIN === DEFAULT_ORIGIN ? "" : ` chat-server-url="${WIDGET_ORIGIN}"`;
  return [
    `${open} src="${WIDGET_ORIGIN}/socket.io/socket.io.js">${close}`,
    `${open} src="${WIDGET_ORIGIN}/chat.js" id="chatPanelScript" apiKey="${apiKey || "YOUR_API_KEY"}"${server}>${close}`,
  ].join("\n");
}

// Optional attributes for the second tag
export const WIDGET_OPTIONS = [
  { attr: 'theme="#4C42D8"', text: "Main colour" },
  { attr: 'position="left"', text: "Show the button on the left (right by default)" },
  { attr: 'bot-name="Chat Support"', text: "Name in the chat header" },
  { attr: 'bot-avatar="🤖"', text: "Emoji or image link next to the name" },
  { attr: 'greeting-text="Hi, there! How can I help you?"', text: "Greeting bubble text" },
  { attr: 'greeting-icon="👋"', text: "Greeting bubble icon" },
  { attr: 'greeting="false"', text: "Turn the greeting bubble off" },
  { attr: 'input-placeholder="Type your message..."', text: "Placeholder in the message box" },
  { attr: 'button-icon="💬"', text: "Icon on the chat button" },
];
