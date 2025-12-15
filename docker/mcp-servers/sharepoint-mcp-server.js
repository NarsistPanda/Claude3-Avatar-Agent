import express from 'express';
import { Client } from '@microsoft/microsoft-graph-client';
import { ClientSecretCredential } from '@azure/identity';

const app = express();
const PORT = 8002;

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

// List sites
app.get('/sites', async (req, res) => {
    try {
        const client = getGraphClient();

        const result = await client.api('/sites')
            .select('id,displayName,webUrl,description')
            .get();

        res.json({
            success: true,
            sites: result.value,
            count: result.value.length,
        });
    } catch (error) {
        console.error('List sites error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});

// Get site info
app.get('/sites/:siteId', async (req, res) => {
    try {
        const { siteId } = req.params;
        const client = getGraphClient();

        const site = await client.api(`/sites/${siteId}`)
            .select('id,displayName,webUrl,description,createdDateTime')
            .get();

        res.json({
            success: true,
            site,
        });
    } catch (error) {
        console.error('Get site error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});

// Get documents from library
app.get('/sites/:siteId/libraries/:libraryName/documents', async (req, res) => {
    try {
        const { siteId, libraryName } = req.params;
        const { limit = 20 } = req.query;
        const client = getGraphClient();

        const result = await client.api(`/sites/${siteId}/drives`)
            .get();

        // Find the library
        const library = result.value.find(drive =>
            drive.name.toLowerCase() === libraryName.toLowerCase()
        );

        if (!library) {
            return res.status(404).json({
                success: false,
                error: 'Library not found',
            });
        }

        const documents = await client.api(`/drives/${library.id}/root/children`)
            .top(parseInt(limit))
            .select('name,size,webUrl,createdDateTime,lastModifiedDateTime')
            .get();

        res.json({
            success: true,
            documents: documents.value,
            count: documents.value.length,
        });
    } catch (error) {
        console.error('Get documents error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});

// Search SharePoint
app.get('/search', async (req, res) => {
    try {
        const { q, siteId } = req.query;
        const client = getGraphClient();

        let searchQuery = {
            requests: [{
                entityTypes: ['driveItem', 'listItem', 'site'],
                query: {
                    queryString: q
                }
            }]
        };

        if (siteId) {
            searchQuery.requests[0].sharePointOneDriveOptions = {
                includeHiddenContent: false
            };
        }

        const result = await client.api('/search/query')
            .post(searchQuery);

        const hits = result.value[0]?.hitsContainers?.[0]?.hits || [];

        res.json({
            success: true,
            results: hits.map(hit => ({
                id: hit.resource.id,
                name: hit.resource.name,
                webUrl: hit.resource.webUrl,
                summary: hit.summary,
            })),
            count: hits.length,
        });
    } catch (error) {
        console.error('Search SharePoint error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});

// Get list items
app.get('/sites/:siteId/lists/:listName/items', async (req, res) => {
    try {
        const { siteId, listName } = req.params;
        const { limit = 20 } = req.query;
        const client = getGraphClient();

        // Get lists
        const lists = await client.api(`/sites/${siteId}/lists`)
            .get();

        const list = lists.value.find(l =>
            l.displayName.toLowerCase() === listName.toLowerCase()
        );

        if (!list) {
            return res.status(404).json({
                success: false,
                error: 'List not found',
            });
        }

        const items = await client.api(`/sites/${siteId}/lists/${list.id}/items`)
            .expand('fields')
            .top(parseInt(limit))
            .get();

        res.json({
            success: true,
            items: items.value,
            count: items.value.length,
        });
    } catch (error) {
        console.error('Get list items error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});

// Create list item
app.post('/sites/:siteId/lists/:listName/items', async (req, res) => {
    try {
        const { siteId, listName } = req.params;
        const { fields } = req.body;
        const client = getGraphClient();

        // Get lists
        const lists = await client.api(`/sites/${siteId}/lists`)
            .get();

        const list = lists.value.find(l =>
            l.displayName.toLowerCase() === listName.toLowerCase()
        );

        if (!list) {
            return res.status(404).json({
                success: false,
                error: 'List not found',
            });
        }

        const item = await client.api(`/sites/${siteId}/lists/${list.id}/items`)
            .post({ fields });

        res.json({
            success: true,
            item,
        });
    } catch (error) {
        console.error('Create list item error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'healthy', service: 'sharepoint-mcp' });
});

app.listen(PORT, () => {
    console.log(`SharePoint MCP server running on port ${PORT}`);
});
