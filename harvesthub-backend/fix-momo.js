
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');

const COLLECTION_KEY = 'b40cfd4e1f654c36b531cc8d23aefc82';
const baseUrl = 'https://sandbox.momodeveloper.mtn.com';

async function fix() {
    const newUserId = uuidv4();
    console.log('New User ID:', newUserId);

    console.log('\n1️⃣ Creating API user...');
    try {
        await axios.post(
            `${baseUrl}/v1_0/apiuser`,
            {
                providerCallbackHost: 'https://webhook.site'
            },
            {
                headers: {
                    'X-Reference-Id': newUserId,
                    'Ocp-Apim-Subscription-Key': COLLECTION_KEY,
                    'Content-Type': 'application/json',
                },
            }
        );
        console.log('User created');
    } catch (err) {
        console.error( err.response?.status, err.response?.data);
        return;
    }

    console.log('\n2️⃣ Getting API key...');
    const keyRes = await axios.post(
        `${baseUrl}/v1_0/apiuser/${newUserId}/apikey`,
        {},
        { headers: { 'Ocp-Apim-Subscription-Key': COLLECTION_KEY } }
    );
    const apiKey = keyRes.data.apiKey;
    console.log('API Key:', apiKey);

    console.log('\n3️⃣ Getting token...');
    const auth = Buffer.from(`${newUserId}:${apiKey}`).toString('base64');
    const tokenRes = await axios.post(
        `${baseUrl}/collection/token/`,
        {},
        {
            headers: {
                Authorization: `Basic ${auth}`,
                'Ocp-Apim-Subscription-Key': COLLECTION_KEY,
            },
        }
    );
    const token = tokenRes.data.access_token;
    console.log('Token obtained');

    const testCases = [
        { phone: '46733123450', amount: '100' },
        { phone: '46733123451', amount: '100' },
        { phone: '46733123452', amount: '100' },
        { phone: '256774290781', amount: '100' },
        { phone: '23058509091', amount: '100' },
        { phone: '46733123450', amount: '1' },
        { phone: '46733123450', amount: '50' },
        { phone: '46733123450', amount: '999' },
    ];

    const results = [];

    for (const tc of testCases) {
        const refId = uuidv4();
        try {
            await axios.post(
                `${baseUrl}/collection/v1_0/requesttopay`,
                {
                    amount: tc.amount,
                    currency: 'EUR',
                    externalId: 'fix-' + Date.now(),
                    payer: {
                        partyIdType: 'MSISDN',
                        partyId: tc.phone,
                    },
                    payerMessage: 'Test',
                    payeeNote: 'Test',
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'X-Reference-Id': refId,
                        'X-Target-Environment': 'sandbox',
                        'Ocp-Apim-Subscription-Key': COLLECTION_KEY,
                        'Content-Type': 'application/json',
                    },
                }
            );
            results.push({ ...tc, refId, sent: true });
        } catch (err) {
            results.push({ ...tc, refId, sent: false, error: err.response?.status });
        }
    }

    console.log('\n⏳ Waiting 10 seconds for all to process...');
    await new Promise(r => setTimeout(r, 10000));

    console.log('\n📋 ========== RESULTS ==========');
    for (const r of results) {
        if (!r.sent) {
            console.log(` Phone: ${r.phone}, Amount: ${r.amount} - SEND FAILED (${r.error})`);
            continue;
        }

        try {
            const statusRes = await axios.get(
                `${baseUrl}/collection/v1_0/requesttopay/${r.refId}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'X-Target-Environment': 'sandbox',
                        'Ocp-Apim-Subscription-Key': COLLECTION_KEY,
                    },
                }
            );
            const s = statusRes.data;
            const icon = s.status === 'SUCCESSFUL' ? '✅' : '';
            console.log(`${icon} Phone: ${r.phone}, Amount: ${r.amount} → ${s.status} ${s.reason ? '(' + s.reason + ')' : ''}`);
        } catch (err) {
            console.log(`⚠️ Phone: ${r.phone}, Amount: ${r.amount} → CHECK FAILED`);
        }
    }
    console.log('================================');

    console.log('\n🔑 Credentials:');
    console.log(`MOMO_USER_ID=${newUserId}`);
    console.log(`MOMO_API_KEY=${apiKey}`);
}

fix().catch(err => {
    console.error('', err.response?.status, err.response?.data || err.message);
});