import React from 'react';
import { CodeBracketIcon, ServerIcon, VariableIcon } from './icons/Icons';

const CodeBlock: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <pre className="bg-gray-900 rounded-md p-4 text-sm text-cyan-300 overflow-x-auto my-4 font-mono">
        <code>{children}</code>
    </pre>
);

const SetupGuide: React.FC = () => {
  return (
    <div className="p-6 lg:p-8 overflow-y-auto h-full text-gray-300 bg-gray-800/60 rounded-lg border border-gray-700">
      <h2 className="text-2xl font-bold text-white mb-4">Real-World Setup Guide for Vercel</h2>
      <p className="mb-6 text-gray-400">
        To make this app work, you need a secure backend to handle API keys and incoming messages (webhooks) from WhatsApp. A frontend-only application cannot do this securely. Here’s the complete guide to building and deploying it on Vercel.
      </p>

      <div className="space-y-8">
        <div>
          <h3 className="flex items-center text-xl font-semibold text-white mb-3">
            <ServerIcon className="h-6 w-6 mr-3 text-blue-400"/>
            Architecture Overview
          </h3>
          <ul className="list-disc list-inside space-y-2 text-gray-400">
            <li><strong>Frontend (React App):</strong> The UI you are seeing now serves as a guide and status page.</li>
            <li><strong>Backend (Vercel Serverless Function):</strong> A secure, server-side function will receive messages from WhatsApp, use the Gemini API to generate a reply, and send it back.</li>
          </ul>
        </div>
        
        <div>
          <h3 className="flex items-center text-xl font-semibold text-white mb-3">
            <VariableIcon className="h-6 w-6 mr-3 text-yellow-400"/>
            Step 1: Vercel Environment Variables
          </h3>
          <p className="mb-2 text-gray-400">
            In your Vercel project settings (under "Settings" &gt; "Environment Variables"), add the following secrets.
          </p>
          <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 space-y-3">
             <div>
                <p className="font-mono text-md text-yellow-300">API_KEY</p>
                <p className="text-sm text-gray-400">Your Google AI API Key for Gemini.</p>
            </div>
            <div>
                <p className="font-mono text-md text-yellow-300">WHATSAPP_ACCESS_TOKEN</p>
                <p className="text-sm text-gray-400">Your permanent access token from the Meta for Developers portal.</p>
            </div>
             <div>
                <p className="font-mono text-md text-yellow-300">WHATSAPP_VERIFY_TOKEN</p>
                <p className="text-sm text-gray-400">A secret string you create (e.g., 'hello-world-123'). You'll provide this to Meta to verify your webhook.</p>
            </div>
             <div>
                <p className="font-mono text-md text-yellow-300">WHATSAPP_PHONE_NUMBER_ID</p>
                <p className="text-sm text-gray-400">The ID for the phone number you are sending messages from.</p>
            </div>
          </div>
        </div>

        <div>
          <h3 className="flex items-center text-xl font-semibold text-white mb-3">
            <CodeBracketIcon className="h-6 w-6 mr-3 text-green-400"/>
            Step 2: Backend Code
          </h3>
          <p className="text-gray-400">
            First, install the necessary backend library:
          </p>
           <CodeBlock>npm install axios</CodeBlock>
           
          <p className="text-gray-400">
            Next, create a new folder named <code className="bg-gray-700 text-sm p-1 rounded-md">api</code> in the root of your project. Inside this folder, create a file named <code className="bg-gray-700 text-sm p-1 rounded-md">whatsapp-webhook.ts</code>. Vercel automatically deploys files in the <code className="bg-gray-700 text-sm p-1 rounded-md">/api</code> directory as serverless functions.
          </p>
          <p className="mt-4 text-gray-400">
            Paste the following code into <code className="bg-gray-700 text-sm p-1 rounded-md">api/whatsapp-webhook.ts</code>:
          </p>
          <CodeBlock>{`// api/whatsapp-webhook.ts
import type { VercelRequest, VercelResponse } from '@vercel/node';
import axios from 'axios';
import { GoogleGenAI } from '@google/genai';

// Initialize Gemini AI with your API key from Vercel's environment variables
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

// Get WhatsApp credentials from Vercel's environment variables
const { WHATSAPP_ACCESS_TOKEN, WHATSAPP_VERIFY_TOKEN, WHATSAPP_PHONE_NUMBER_ID } = process.env;

// Function to generate a dynamic reply using the Gemini API
async function getAIReply(incomingMessage: string): Promise<string> {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: \`A user sent this WhatsApp message: "\${incomingMessage}". Generate a professional, friendly, and concise auto-reply. Acknowledge their message and say someone will reply soon. Just provide the reply text.\`,
            config: { maxOutputTokens: 60, temperature: 0.5 }
        });
        const text = response.text;
        // Fallback message if AI returns an empty response
        return text?.trim() || "Thanks for your message! We'll get back to you shortly.";
    } catch (error) {
        console.error("Gemini API error:", error);
        // Fallback message in case of an API error
        return "Thank you for your message. We have received it and will respond as soon as possible.";
    }
}

// Function to send a message using the WhatsApp Business API
async function sendWhatsAppMessage(to: string, text: string) {
    try {
        await axios.post(
            \`https://graph.facebook.com/v19.0/\${WHATSAPP_PHONE_NUMBER_ID}/messages\`,
            {
                messaging_product: 'whatsapp',
                to: to,
                text: { body: text },
            },
            {
                headers: { 'Authorization': \`Bearer \${WHATSAPP_ACCESS_TOKEN}\` },
            }
        );
        console.log(\`Successfully sent reply to \${to}\`);
    } catch (error: any) {
        console.error("Error sending WhatsApp message:", error.response?.data || error.message);
    }
}

// The main serverless function handler
export default async function handler(req: VercelRequest, res: VercelResponse) {
    // 1. Handle Webhook Verification from Meta (this is a one-time setup)
    if (req.method === 'GET') {
        const mode = req.query['hub.mode'];
        const token = req.query['hub.verify_token'];
        const challenge = req.query['hub.challenge'];

        if (mode === 'subscribe' && token === WHATSAPP_VERIFY_TOKEN) {
            console.log('WEBHOOK_VERIFIED');
            return res.status(200).send(challenge);
        } else {
            return res.status(403).send('Forbidden');
        }
    }

    // 2. Handle Incoming Messages from WhatsApp users
    if (req.method === 'POST') {
        const body = req.body;

        if (body.object === 'whatsapp_business_account') {
            const message = body.entry?.[0]?.changes?.[0]?.value?.messages?.[0];

            if (message && message.type === 'text') {
                const from = message.from; // Sender's phone number
                const incomingText = message.text.body;
                
                // Generate the AI-powered reply
                const aiReplyText = await getAIReply(incomingText);
                
                // Send the reply back to the user
                await sendWhatsAppMessage(from, aiReplyText);
            }
        }
        // Respond to Meta to acknowledge we received the event
        return res.status(200).send('EVENT_RECEIVED');
    }

    // 3. Handle any other HTTP methods
    return res.status(405).send('Method Not Allowed');
}`}
          </CodeBlock>
        </div>
         <div>
          <h3 className="flex items-center text-xl font-semibold text-white mb-3">
            <CodeBracketIcon className="h-6 w-6 mr-3 text-green-400"/>
            Step 3: Deploy to Vercel
          </h3>
          <ul className="list-decimal list-inside space-y-2 text-gray-400">
            <li>Commit your code (including the new `api` directory) and push it to your Git repository (GitHub, etc.).</li>
            <li>Connect your repository to a new project on Vercel.</li>
            <li>Vercel will automatically detect it's a React app, run `npm run build`, and deploy your serverless function.</li>
            <li>Once deployed, you will get a production URL (e.g., `https://your-app-name.vercel.app`).</li>
          </ul>
        </div>
         <div>
          <h3 className="flex items-center text-xl font-semibold text-white mb-3">
            <ServerIcon className="h-6 w-6 mr-3 text-blue-400"/>
            Step 4: Configure WhatsApp Webhook
          </h3>
          <p className="text-gray-400">
            Finally, connect your Vercel deployment to Meta:
          </p>
          <ul className="list-decimal list-inside space-y-2 text-gray-400 mt-2">
            <li>Go to your app in the <a href="https://developers.facebook.com/apps/" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">Meta for Developers</a> portal.</li>
            <li>Navigate to WhatsApp &gt; Configuration.</li>
            <li>Find the "Webhook" section and click "Edit".</li>
            <li><strong>Callback URL:</strong> Enter your Vercel URL, followed by `/api/whatsapp-webhook`. (e.g., `https://your-app-name.vercel.app/api/whatsapp-webhook`).</li>
            <li><strong>Verify token:</strong> Enter the same secret string you created for the `WHATSAPP_VERIFY_TOKEN` environment variable.</li>
            <li>Click "Verify and save".</li>
            <li>After verifying, click "Manage" next to Webhook fields and subscribe to the `messages` event.</li>
          </ul>
           <p className="mt-4 text-gray-400">
            That's it! Your auto-responder is now live. Send a message to your WhatsApp number to test it.
          </p>
        </div>
      </div>
    </div>
  );
};

export default SetupGuide;