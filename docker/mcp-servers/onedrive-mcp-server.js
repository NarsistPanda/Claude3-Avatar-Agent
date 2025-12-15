import express from 'express';
import { Client } from '@microsoft/microsoft-graph-client';
import { ClientSecretCredential } from '@azure/identity';

const app = express();
const PORT = 8003;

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

// List files
app.get('/files', async (req, res) => {
    try {
        const { path = '/', limit = 20 } = req.query;
        const client = getGraphClient();

        let endpoint = '/me/drive/root/children';
        if (path !== '/') {
            endpoint = `/me/drive/root:${path}:/children`;
        }

        const result = await client.api(endpoint)
            .top(parseInt(limit))
            .select('name,size,webUrl,createdDateTime,lastModifiedDateTime,folder,file')
            .get();

        res.json({
            success: true,
            files: result.value,
            count: result.value.length,
        });
    } catch (error) {
        console.error('List files error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});

// Get file content
app.get('/files/:fileId/content', async (req, res) => {
    try {
        const { fileId } = req.params;
        const client = getGraphClient();

        const content = await client.api(`/me/drive/items/${fileId}/content`)
            .getStream();

        // Convert stream to buffer
        const chunks = [];
        for await (const chunk of content) {
            chunks.push(chunk);
        }
        const buffer = Buffer.concat(chunks);

        res.json({
            success: true,
            content: buffer.toString('base64'),
            encoding: 'base64',
        });
    } catch (error) {
        console.error('Get file content error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});

// Get file metadata
app.get('/files/:fileId/metadata', async (req, res) => {
    try {
        const { fileId } = req.params;
        const client = getGraphClient();

        const metadata = await client.api(`/me/drive/items/${fileId}`)
            .get();

        res.json({
            success: true,
            metadata,
        });
    } catch (error) {
        console.error('Get file metadata error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});

// Upload file
app.post('/files/upload', async (req, res) => {
    try {
        const { path = '/', fileName, content } = req.body;
        const client = getGraphClient();

        if (!fileName || !content) {
            return res.status(400).json({
                success: false,
                error: 'fileName and content are required',
            });
        }

        const buffer = Buffer.from(content, 'base64');
        const uploadPath = path === '/' ? `/${fileName}` : `${path}/${fileName}`;

        const result = await client.api(`/me/drive/root:${uploadPath}:/content`)
            .put(buffer);

        res.json({
            success: true,
            file: result,
        });
    } catch (error) {
        console.error('Upload file error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});

// Search OneDrive
app.get('/search', async (req, res) => {
    try {
        const { q } = req.query;
        const client = getGraphClient();

        if (!q) {
            return res.status(400).json({
                success: false,
                error: 'Search query (q) is required',
            });
        }

        const result = await client.api('/me/drive/root/search(q=\'{q}\')')
            .get();

        res.json({
            success: true,
            results: result.value,
            count: result.value.length,
        });
    } catch (error) {
        console.error('Search OneDrive error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});

// Share file
app.post('/files/:fileId/share', async (req, res) => {
    try {
        const { fileId } = req.params;
        const { type = 'view', scope = 'anonymous' } = req.body;
        const client = getGraphClient();

        const permission = await client.api(`/me/drive/items/${fileId}/createLink`)
            .post({
                type,
                scope,
            });

        res.json({
            success: true,
            shareLink: permission.link.webUrl,
            permission,
        });
    } catch (error) {
        console.error('Share file error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'healthy', service: 'onedrive-mcp' });
});

app.listen(PORT, () => {
    console.log(`OneDrive MCP server running on port ${PORT}`);
});
