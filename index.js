
require('dotenv').config();

const express = require('express');
const axios = require('axios');
const app = express();

app.set('view engine', 'pug');
app.use(express.static(__dirname + '/public'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// HubSpot authentication
const HUBSPOT_ACCESS_TOKEN = process.env.HUBSPOT_ACCESS_TOKEN;
const HUBSPOT_API = 'https://api.hubapi.com/crm/v3/objects/contacts';

if (!HUBSPOT_ACCESS_TOKEN) {
    console.error('Missing HUBSPOT_ACCESS_TOKEN in .env file.');
    process.exit(1);
}

const headers = {
    Authorization: `Bearer ${HUBSPOT_ACCESS_TOKEN}`,
    'Content-Type': 'application/json'
};

// Practicum contact email addresses
const practicumEmails = [
    'corporate.website@example.com',
    'customer.portal@example.com',
    'ecommerce.platform@example.com',
    'testingexam@example.com'
];

// ROUTE 1: Retrieve all contacts and display practicum contacts
app.get('/', async (req, res) => {
    try {
        let allContacts = [];
        let after = undefined;

        do {
            const response = await axios.get(HUBSPOT_API, {
                headers,
                params: {
                    limit: 100,
                    properties: 'firstname,lastname,email,technology,project_status',
                    ...(after ? { after } : {})
                }
            });

            allContacts = allContacts.concat(response.data.results);
            after = response.data.paging?.next?.after;

        } while (after);

        const filteredContacts = allContacts.filter(contact =>
            practicumEmails.includes(contact.properties.email)
        );

        console.log(`Retrieved ${allContacts.length} contacts.`);
        console.log(`Displaying ${filteredContacts.length} practicum contacts.`);

        res.render('homepage', {
            title: 'HubSpot Contacts | Integrating With HubSpot I Practicum',
            data: filteredContacts
        });

    } catch (error) {
        console.error('HubSpot API error:', error.response?.data || error.message);
        res.status(500).send('Unable to retrieve HubSpot contacts.');
    }
});

// ROUTE 2: Display the contact creation form
app.get('/update-cobj', (req, res) => {
    res.render('updates', {
        title: 'Update Custom Object Form | Integrating With HubSpot I Practicum'
    });
});

// ROUTE 3: Create a new HubSpot Contact
app.post('/update-cobj', async (req, res) => {
    const {
        firstname,
        lastname,
        email,
        technology,
        project_status
    } = req.body;

    if (!firstname || !lastname || !email || !technology || !project_status) {
        return res.status(400).render('updates', {
            title: 'Update Custom Object Form | Integrating With HubSpot I Practicum',
            error: 'Please complete all required fields.',
            formData: req.body
        });
    }

    const contact = {
        properties: {
            firstname,
            lastname,
            email,
            technology,
            project_status
        }
    };

    try {
        await axios.post(HUBSPOT_API, contact, { headers });
        res.redirect('/');

    } catch (error) {
        console.error('HubSpot contact creation error:', error.response?.data || error.message);

        res.status(500).render('updates', {
            title: 'Update Custom Object Form | Integrating With HubSpot I Practicum',
            error: error.response?.data?.message || 'Unable to create the contact.',
            formData: req.body
        });
    }
});

// Localhost
app.listen(3000, () => {
    console.log('Listening on http://localhost:3000');
});
