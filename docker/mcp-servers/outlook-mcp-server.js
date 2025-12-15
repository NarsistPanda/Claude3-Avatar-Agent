import express from 'express';
import { Client } from '@microsoft/microsoft-graph-client';
import { ClientSecretCredential } from '@azure/identity';

const app = express();
const PORT = 8001;

app.use(express.json());

// Initialize Microsoft Graph client
function getGraphClient() {
    const credential = new ClientSecretCredential(
        process.env.MICROSOFT_TENANT_ID,
        process.env.MICROSOFT_CLIENT_ID,
        process.env.MICROSOFT_CLIENT_SECRET
    );

    return Client.initWithMiddleware({
        authProvider: {
            getAccessToken: async () => {
                const token = await credential.getToken('https://graph.microsoft.com/.default');
                return token.token;
            }
        }
    });
}

// Get messages
app.get('/messages', async (req, res) => {
    try {
        const { folder = 'inbox', limit = 10, unreadOnly = false } = req.query;
        const client = getGraphClient();

        let query = client.api(`/me/mailFolders/${folder}/messages`)
            .top(parseInt(limit))
            .select('subject,from,receivedDateTime,bodyPreview,isRead');

        if (unreadOnly === 'true') {
            query = query.filter('isRead eq false');
        }

        const result = await query.get();

        res.json({
            success: true,
            messages: result.value,
            count: result.value.length,
        });
    } catch (error) {
        console.error('Get messages error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});

// Send email
app.post('/messages/send', async (req, res) => {
    try {
        const { to, subject, body, cc, bcc } = req.body;
        const client = getGraphClient();

        const message = {
            subject,
            body: {
                contentType: 'Text',
                content: body,
            },
            toRecipients: Array.isArray(to) ? to.map(email => ({
                emailAddress: { address: email }
            })) : [{ emailAddress: { address: to } }],
        };

        if (cc) {
            message.ccRecipients = Array.isArray(cc) ? cc.map(email => ({
                emailAddress: { address: email }
            })) : [{ emailAddress: { address: cc } }];
        }

        if (bcc) {
            message.bccRecipients = Array.isArray(bcc) ? bcc.map(email => ({
                emailAddress: { address: email }
            })) : [{ emailAddress: { address: bcc } }];
        }

        await client.api('/me/sendMail').post({ message });

        res.json({
            success: true,
            message: 'Email sent successfully',
        });
    } catch (error) {
        console.error('Send email error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});

// Search emails
app.get('/messages/search', async (req, res) => {
    try {
        const { q, limit = 10 } = req.query;
        const client = getGraphClient();

        const result = await client.api('/me/messages')
            .search(`"${q}"`)
            .top(parseInt(limit))
            .select('subject,from,receivedDateTime,bodyPreview')
            .get();

        res.json({
            success: true,
            results: result.value,
            count: result.value.length,
        });
    } catch (error) {
        console.error('Search emails error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});

// Get calendar events
app.get('/calendar/events', async (req, res) => {
    try {
        const { startDate, endDate, limit = 10 } = req.query;
        const client = getGraphClient();

        let query = client.api('/me/calendar/events')
            .top(parseInt(limit))
            .select('subject,start,end,location,attendees,organizer');

        if (startDate) {
            const filter = `start/dateTime ge '${startDate}'`;
            query = query.filter(filter);
        }

        const result = await query.get();

        res.json({
            success: true,
            events: result.value,
            count: result.value.length,
        });
    } catch (error) {
        console.error('Get calendar events error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});

// Create calendar event
app.post('/calendar/events', async (req, res) => {
    try {
        const { subject, start, end, location, attendees, body } = req.body;
        const client = getGraphClient();

        const event = {
            subject,
            start: {
                dateTime: start,
                timeZone: 'UTC',
            },
            end: {
                dateTime: end,
                timeZone: 'UTC',
            },
        };

        if (location) {
            event.location = { displayName: location };
        }

        if (attendees && Array.isArray(attendees)) {
            event.attendees = attendees.map(email => ({
                emailAddress: { address: email },
                type: 'required',
            }));
        }

        if (body) {
            event.body = {
                contentType: 'Text',
                content: body,
            };
        }

        const result = await client.api('/me/calendar/events').post(event);

        res.json({
            success: true,
            event: result,
        });
    } catch (error) {
        console.error('Create calendar event error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'healthy', service: 'outlook-mcp' });
});

app.listen(PORT, () => {
    console.log(`Outlook MCP server running on port ${PORT}`);
});
