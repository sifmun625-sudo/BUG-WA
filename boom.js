const express = require('express');
const bodyParser = require('body-parser');
const axios = require('axios');
const twilio = require('twilio');
const MessagingResponse = twilio.twiml.MessagingResponse;

const app = express();
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

const PORT = process.env.PORT || 3000;

// Image Logo URL
const LOGO_URL = 'https://files.catbox.moe/g3amqr.jpg';

// Welcome Menu Layout
const getMenuText = () => {
    return `*╔════════════════╗*
*║      XRISE AI BOT      ║*
*╚════════════════╝*

👋 Welcome to XRISE WhatsApp Bot! I am here to assist you.

*📥 DOWNLOAD COMMANDS:*
🔹 *.song <name or link>* - Download MP3 Songs 🎵
🔹 *.video <YT link>* - Download YouTube Videos 🎥
🔹 *.fb <FB link>* - Download Facebook Videos 🌐

*🧠 AI COMMAND:*
🔹 *.ai <your question>* - Chat with Gemini AI 💬

_Developed by Rush Dewon_`;
};

// Webhook Route
app.post('/webhook', async (req, res) => {
    const msg = req.body.Body ? req.body.Body.trim() : '';
    const from = req.body.From;
    
    console.log(`[Message Received] From: ${from} | Msg: ${msg}`);
    
    const twiml = new MessagingResponse();
    const reply = twiml.message();

    try {
        const lowerMsg = msg.toLowerCase();

        // 1. MENU COMMANDS WITH IMAGE LOGO
        if (lowerMsg === 'hi' || lowerMsg === 'hello' || lowerMsg === 'menu' || lowerMsg === '.menu') {
            reply.body(getMenuText());
            reply.media(LOGO_URL);
            
            res.writeHead(200, { 'Content-Type': 'text/xml' });
            return res.end(twiml.toString());
        }

        // 2. SONG DOWNLOADER (.song)
        if (lowerMsg.startsWith('.song ')) {
            const query = msg.substring(6).trim();
            if (!query) {
                reply.body("❌ Please provide a song name or YouTube link.\n💡 Example: *.song Malathee*");
            } else {
                reply.body(`🎵 Searching for "${query}"... Please wait.`);
                
                axios.get(`https://api.dreaded.site/api/ytdl/video?url=${encodeURIComponent(query)}`)
                    .then(async (response) => {
                        if (response.data && response.data.result) {
                            const downloadUrl = response.data.result.download.url;
                            const title = response.data.result.title;
                            
                            await axios.post(`https://api.twilio.com/2010-04-01/Accounts/${req.body.AccountSid}/Messages.json`, 
                                new URLSearchParams({
                                    'To': from,
                                    'From': req.body.To,
                                    'Body': `✅ *Title:* ${title}\n\n👇 Download your audio here:`,
                                    'MediaUrl': downloadUrl
                                }), {
                                    auth: { username: req.body.AccountSid, password: process.env.TWILIO_AUTH_TOKEN || '' }
                                }
                            );
                        }
                    }).catch(err => console.log("Song Download Error: ", err.message));
            }
            res.writeHead(200, { 'Content-Type': 'text/xml' });
            return res.end(twiml.toString());
        }

        // 3. VIDEO DOWNLOADER (.video)
        if (lowerMsg.startsWith('.video ')) {
            const url = msg.substring(7).trim();
            if (!url) {
                reply.body("❌ Please provide a valid YouTube video link.\n💡 Example: *.video <link>*");
            } else {
                reply.body(`🎥 Processing your video... Please wait.`);
                
                axios.get(`https://api.dreaded.site/api/ytdl/video?url=${encodeURIComponent(url)}`)
                    .then(async (response) => {
                        if (response.data && response.data.result) {
                            const downloadUrl = response.data.result.download.url;
                            const title = response.data.result.title;
                            
                            await axios.post(`https://api.twilio.com/2010-04-01/Accounts/${req.body.AccountSid}/Messages.json`, 
                                new URLSearchParams({
                                    'To': from,
                                    'From': req.body.To,
                                    'Body': `🎬 *${title}*\n\n👇 Download your video here:\n${downloadUrl}`
                                }), {
                                    auth: { username: req.body.AccountSid, password: process.env.TWILIO_AUTH_TOKEN || '' }
                                }
                            );
                        }
                    }).catch(err => console.log("Video Download Error: ", err.message));
            }
            res.writeHead(200, { 'Content-Type': 'text/xml' });
            return res.end(twiml.toString());
        }

        // 4. FACEBOOK DOWNLOADER (.fb)
        if (lowerMsg.startsWith('.fb ')) {
            const url = msg.substring(4).trim();
            if (!url) {
                reply.body("❌ Please provide a valid Facebook video link.\n💡 Example: *.fb <link>*");
            } else {
                reply.body(`🌐 Fetching Facebook video... Please wait.`);
                
                axios.get(`https://api.dreaded.site/api/fbdl?url=${encodeURIComponent(url)}`)
                    .then(async (response) => {
                        if (response.data && response.data.result) {
                            const downloadUrl = response.data.result.hd || response.data.result.sd;
                            
                            await axios.post(`https://api.twilio.com/2010-04-01/Accounts/${req.body.AccountSid}/Messages.json`, 
                                new URLSearchParams({
                                    'To': from,
                                    'From': req.body.To,
                                    'Body': `✅ Facebook video is ready!\n\n👇 Download here:\n${downloadUrl}`
                                }), {
                                    auth: { username: req.body.AccountSid, password: process.env.TWILIO_AUTH_TOKEN || '' }
                                }
                            );
                        }
                    }).catch(err => console.log("FB Download Error: ", err.message));
            }
            res.writeHead(200, { 'Content-Type': 'text/xml' });
            return res.end(twiml.toString());
        }

        // 5. GEMINI AI CHAT (.ai)
        if (lowerMsg.startsWith('.ai ')) {
            const userPrompt = msg.substring(4).trim();
            if (!userPrompt) {
                reply.body("❌ Please ask a question.\n💡 Example: *.ai Who are you?*");
            } else {
                reply.body("🧠 Thinking...");
                
                axios.post(`https://api.dreaded.site/api/gemini?prompt=${encodeURIComponent(userPrompt)}`)
                    .then(async (response) => {
                        let aiResponse = "❌ Sorry, I couldn't get an answer.";
                        if (response.data && response.data.result) {
                            aiResponse = response.data.result;
                        }
                        
                        await axios.post(`https://api.twilio.com/2010-04-01/Accounts/${req.body.AccountSid}/Messages.json`, 
                            new URLSearchParams({
                                'To': from,
                                'From': req.body.To,
                                'Body': `🤖 *XRISE AI:* \n\n${aiResponse}`
                            }), {
                                auth: { username: req.body.AccountSid, password: process.env.TWILIO_AUTH_TOKEN || '' }
                            }
                        );
                    }).catch(err => console.log("AI Error: ", err.message));
            }
            res.writeHead(200, { 'Content-Type': 'text/xml' });
            return res.end(twiml.toString());
        }

        // Default Response
        reply.body("❓ I didn't understand that command. Type *menu* to see all features.");
        res.writeHead(200, { 'Content-Type': 'text/xml' });
        res.end(twiml.toString());

    } catch (error) {
        console.error("Webhook Error: ", error);
        reply.body("❌ System error occurred. Please try again later.");
        res.writeHead(200, { 'Content-Type': 'text/xml' });
        res.end(twiml.toString());
    }
});

app.listen(PORT, () => {
    console.log(`🚀 XRISE Bot Server is running on port ${PORT}`);
});
