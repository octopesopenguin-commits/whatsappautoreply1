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
            contents: `A user sent this WhatsApp message: "${incomingMessage}". Generate a professional, friendly, and concise auto-reply. Acknowledge their message and say someone will reply soon. Just provide the reply text.`,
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
            `https://graph.facebook.com/v19.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`,
            {
                messaging_product: 'whatsapp',
                to: to,
                text: { body: text },
            },
            {
                headers: { 'Authorization': `Bearer ${WHATSAPP_ACCESS_TOKEN}` },
            }
        );
        console.log(`Successfully sent reply to ${to}`);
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
}
